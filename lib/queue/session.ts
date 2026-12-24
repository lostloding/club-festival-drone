import 'server-only';
import { createHash, randomBytes, randomInt, randomUUID, timingSafeEqual } from 'node:crypto';
import { cookies } from 'next/headers';
import { database, places } from '../live/data';
import { change, readState, shared, type State } from '../live/store';
import { isActive, playerView, tryRecovery, type Attempts, type Player, type PlayerView } from './player';
import { join, remove, type JoinProblem } from './queue';

const COOKIE = '__Host-player';
const KEEP_MS = 7 * 24 * 60 * 60_000;
// 사파리와 홈 화면 앱처럼 쿠키가 따로인 곳에서도 이어 볼 수 있게 몇 개까지 함께 쓴다.
const MAX_TOKENS = 5;
const developing = process.env.NODE_ENV === 'development';

const hash = (secret: string) => createHash('sha256').update(secret).digest('hex');
const same = (a: string, b: string) => a.length === b.length && timingSafeEqual(Buffer.from(a), Buffer.from(b));

async function remember(id: string, secret: string) {
  (await cookies()).set(COOKIE, `${id}.${secret}`, {
    httpOnly: true, secure: true, path: '/', maxAge: KEEP_MS / 1000,
    // 미리보기는 다른 사이트 안의 작은 창에서 열려서 lax 쿠키가 저장되지 않는다.
    ...(developing ? { sameSite: 'none' as const, partitioned: true } : { sameSite: 'lax' as const }),
  });
}

const forgetCookie = async () => (await cookies()).set(COOKIE, '', { httpOnly: true, secure: true, path: '/', maxAge: 0, ...(developing ? { sameSite: 'none' as const, partitioned: true } : {}) });

export async function readPlayer(id: string): Promise<Player | null> {
  const db = database();
  if (!db) return shared.memory.players.get(id) ?? null;
  return ((await places(db).players.doc(id).get()).data() as Player | undefined) ?? null;
}

export type Session = { id: string; player: Player };

export async function currentPlayer(): Promise<Session | null> {
  const [id, secret] = ((await cookies()).get(COOKIE)?.value ?? '').split('.');
  if (!secret || !/^[0-9a-f-]{36}$/.test(id)) return null;
  const player = await readPlayer(id);
  if (!player || player.createdAt + KEEP_MS < Date.now()) return null;
  const given = hash(secret);
  return player.tokens.some((token) => same(token, given)) ? { id, player } : null;
}

export const viewFor = (state: State, session: Session | null): PlayerView =>
  playerView(state.queue, session?.id ?? null, session?.player ?? null, Date.now());

// 줄에서 막 나갔으면 들고 있던 기록이 예전 것이라 다시 읽는다.
export async function freshView(state: State, session: Session | null): Promise<PlayerView> {
  if (!session) return viewFor(state, null);
  const { turn, waiting } = state.queue;
  if (turn?.id === session.id || waiting.some(({ id }) => id === session.id)) return viewFor(state, session);
  const player = await readPlayer(session.id);
  return viewFor(state, player && { id: session.id, player });
}

export async function currentView(): Promise<PlayerView> {
  const [session, state] = await Promise.all([currentPlayer(), readState()]);
  return freshView(state, session);
}

type Joined = { problem: JoinProblem | 'already' | null; view: PlayerView; calledUntil: number | null };

export async function joinLine({ number, name }: { number: string; name: string }): Promise<Joined> {
  const before = await currentPlayer();
  if (before) {
    const view = await freshView(await readState(), before);
    if (view.me && isActive(view.me.status)) return { problem: 'already', view, calledUntil: null };
  }
  const id = randomUUID();
  const secret = randomBytes(32).toString('base64url');
  const code = String(randomInt(10_000)).padStart(4, '0');
  const player: Player = { number, name, code, tokens: [hash(secret)], status: 'waiting', noShows: 0, result: null, createdAt: Date.now() };
  const { value, state, calledUntil } = await change((draft) => {
    const step = join(draft.queue, { id, number, name });
    if (typeof step === 'string') return step;
    draft.player(id, player);
    draft.take(step);
    return null;
  });
  if (value) return { problem: value, view: viewFor(state, null), calledUntil };
  await remember(id, secret);
  return { problem: null, view: viewFor(state, { id, player }), calledUntil };
}

// 게임을 하고 있으면 지울 수 없다. 이미 나온 점수는 순위에 쓰이므로 이 폰의 기억만 지운다.
export async function forgetMe(): Promise<{ playing: boolean; view: PlayerView; calledUntil: number | null }> {
  const session = await currentPlayer();
  if (!session) {
    await forgetCookie();
    return { playing: false, view: viewFor(await readState(), null), calledUntil: null };
  }
  const { value: playing, state, calledUntil } = await change((draft) => {
    const { turn } = draft.queue;
    if (turn?.id === session.id && turn.status === 'playing') return true;
    const step = remove(draft.queue, session.id);
    if (step) draft.take(step);
    if (step || !session.player.result) draft.forget(session.id);
    return false;
  });
  if (playing) return { playing, view: viewFor(state, session), calledUntil };
  await forgetCookie();
  return { playing, view: viewFor(state, null), calledUntil };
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
  await remember(found.id, secret);
  const player = await readPlayer(found.id);
  return freshView(await readState(), player && { id: found.id, player });
}
