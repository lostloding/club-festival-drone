import 'server-only';
import { createHash, randomBytes, randomInt, randomUUID, timingSafeEqual } from 'node:crypto';
import { cookies } from 'next/headers';
import { database, places } from '../live/data';
import { change, readPeople, readState, shared, type State } from '../live/store';
import { placeOf } from '../people/board';
import { barrierFor, missesOf, personKey, sameNumber, type Barrier } from '../people/people';
import { isActive, playerView, tryRecovery, type Attempts, type Player, type PlayerView } from './player';
import { readPlayer } from './players';
import { join, remove, type JoinProblem } from './queue';
import { numberFits, type Rules } from './rules';

const COOKIE = '__Host-player';
const DAY_MS = 24 * 60 * 60_000;
const DEFAULT_DAYS = 7;
// 사파리와 홈 화면 앱처럼 쿠키가 따로인 곳에서도 이어 볼 수 있게 몇 개까지 함께 쓴다.
const MAX_TOKENS = 5;
const developing = process.env.NODE_ENV === 'development';

const hash = (secret: string) => createHash('sha256').update(secret).digest('hex');
const same = (a: string, b: string) => a.length === b.length && timingSafeEqual(Buffer.from(a), Buffer.from(b));

const keepUntil = ({ createdAt, keepUntil: until }: Player) => until ?? createdAt + DEFAULT_DAYS * DAY_MS;

async function remember(id: string, secret: string, until: number) {
  (await cookies()).set(COOKIE, `${id}.${secret}`, {
    httpOnly: true, secure: true, path: '/', maxAge: Math.max(0, Math.round((until - Date.now()) / 1000)),
    // 미리보기는 다른 사이트 안의 작은 창에서 열려서 lax 쿠키가 저장되지 않는다.
    ...(developing ? { sameSite: 'none' as const, partitioned: true } : { sameSite: 'lax' as const }),
  });
}

const forgetCookie = async () => (await cookies()).set(COOKIE, '', { httpOnly: true, secure: true, path: '/', maxAge: 0, ...(developing ? { sameSite: 'none' as const, partitioned: true } : {}) });

export type Session = { id: string; player: Player };

export async function currentPlayer(): Promise<Session | null> {
  const [id, secret] = ((await cookies()).get(COOKIE)?.value ?? '').split('.');
  if (!secret || !/^[0-9a-f-]{36}$/.test(id)) return null;
  const player = await readPlayer(id);
  if (!player || keepUntil(player) < Date.now()) return null;
  const given = hash(secret);
  return player.tokens.some((token) => same(token, given)) ? { id, player } : null;
}

export const viewFor = (state: State, session: Session | null): PlayerView =>
  playerView(state, session?.id ?? null, session?.player ?? null, Date.now());

// 줄에서 막 나갔으면 들고 있던 기록이 예전 것이라 다시 읽는다.
export async function freshView(state: State, session: Session | null): Promise<PlayerView> {
  if (!session) return viewFor(state, null);
  const { turn, waiting } = state.queue;
  if (turn?.id === session.id || waiting.some(({ id }) => id === session.id)) return viewFor(state, session);
  const player = await readPlayer(session.id);
  if (!player) return viewFor(state, null);
  const place = player.result && placeOf(await readPeople(), state.queue.rules, player);
  return playerView(state, session.id, player, Date.now(), place);
}

export async function currentView(): Promise<PlayerView> {
  const [session, state] = await Promise.all([currentPlayer(), readState()]);
  return freshView(state, session);
}

export type Refusal = Barrier | { problem: JoinProblem | 'already' } | { problem: 'number'; rules: Rules };
type Joined = { refusal: Refusal | null; view: PlayerView };

export async function joinLine({ number, name }: { number: string; name: string }): Promise<Joined> {
  const before = await currentPlayer();
  if (before) {
    const view = await freshView(await readState(), before);
    if (view.me && isActive(view.me.status)) return { refusal: { problem: 'already' }, view };
  }
  const id = randomUUID();
  const secret = randomBytes(32).toString('base64url');
  const code = String(randomInt(10_000)).padStart(4, '0');
  const joinedAt = Date.now();
  const player: Player = { number, name, code, tokens: [hash(secret)], status: 'waiting', noShows: 0, result: null, createdAt: joinedAt };
  const { value, state } = await change((draft): Refusal | Player => {
    const { queue, people, at } = draft;
    const { rules } = queue;
    if (!numberFits(number, rules)) return { problem: 'number', rules };
    const { barrier, allowed } = barrierFor(people, rules, { number, name }, at);
    // 봐주기로 한 사람도 또 놓치면 빠지도록, 쌓인 노쇼는 한 번 남은 만큼만 옮긴다.
    const noShows = Math.min(missesOf(people, rules, { number, name }), rules.noShowLimit - 1);
    const step = join(queue, { id, number, name, noShows });
    if (typeof step === 'string') return { problem: step };
    if (barrier && !allowed) return barrier;
    if (barrier) sameNumber(people, number).filter((person) => person.allowed).forEach((person) => draft.person(person, (saved) => ({ ...saved, allowed: false })));
    draft.person({ number, name }, (person) => ({ ...person, status: 'waiting', playerId: id, joinedAt }));
    const saved: Player = { ...player, noShows, keepUntil: joinedAt + rules.keepDays * DAY_MS };
    draft.player(id, saved);
    draft.take(step);
    return saved;
  });
  if ('problem' in value) return { refusal: value, view: viewFor(state, null) };
  await remember(id, secret, keepUntil(value));
  return { refusal: null, view: viewFor(state, { id, player: value }) };
}

// 게임을 하고 있으면 지울 수 없다. 이미 나온 점수는 순위에 쓰이므로 이 폰의 기억만 지운다.
export async function forgetMe(): Promise<{ playing: boolean; view: PlayerView }> {
  const session = await currentPlayer();
  if (!session) {
    await forgetCookie();
    return { playing: false, view: viewFor(await readState(), null) };
  }
  const { value: playing, state } = await change((draft) => {
    const { turn } = draft.queue;
    if (turn?.id === session.id && turn.status !== 'called') return true;
    const step = remove(draft.queue, session.id);
    if (step) draft.take(step);
    if (step || !session.player.result) {
      draft.forget(session.id);
      const [change] = step?.changes ?? [session.player];
      // 점수도 노쇼도 없으면 남길 기록이 없다.
      if (draft.people.list[personKey(change)]) {
        draft.person(change, (person) => {
          if (!person.scores.length && !person.noShows && !person.blocked) return null;
          return person.playerId === session.id ? { ...person, playerId: null } : person;
        });
      }
    } else draft.player(session.id, { push: [] });
    return false;
  });
  if (playing) return { playing, view: viewFor(state, session) };
  await forgetCookie();
  return { playing, view: viewFor(state, null) };
}

export async function recover(number: string, code: string): Promise<'locked' | 'wrong' | PlayerView> {
  const secret = randomBytes(32).toString('base64url');
  const token = hash(secret);
  const db = database();
  const now = Date.now();
  const withToken = (player: Player) => [...player.tokens, token].slice(-MAX_TOKENS);

  let found: { id: string | null; locked: boolean };
  if (!db) {
    const { players, attempts } = shared.memory;
    const list = [...players].map(([id, player]) => ({ ...player, id })).filter((player) => player.number === number);
    const result = tryRecovery(attempts.get(number) ?? null, list, code, now);
    if (result.attempts) attempts.set(number, result.attempts);
    else attempts.delete(number);
    if (result.id) players.get(result.id)!.tokens = withToken(players.get(result.id)!);
    found = result;
  } else {
    const { players, recovery } = places(db);
    found = await db.runTransaction(async (transaction) => {
      const ref = recovery.doc(number);
      const [saved, snapshot] = await Promise.all([transaction.get(ref), transaction.get(players.where('number', '==', number))]);
      const list = snapshot.docs.map((doc) => ({ ...(doc.data() as Player), id: doc.id }));
      const result = tryRecovery((saved.data() as Attempts | undefined) ?? null, list, code, now);
      if (result.attempts) transaction.set(ref, result.attempts);
      else transaction.delete(ref);
      if (result.id) transaction.update(players.doc(result.id), { tokens: withToken(list.find(({ id }) => id === result.id)!) });
      return result;
    });
  }
  if (!found.id) return found.locked ? 'locked' : 'wrong';
  const player = await readPlayer(found.id);
  if (player) await remember(found.id, secret, keepUntil(player));
  return freshView(await readState(), player && { id: found.id, player });
}
