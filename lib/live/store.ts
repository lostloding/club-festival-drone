import 'server-only';
import { newGame, type Game, type Result } from '../game/game';
import { noticesFor, type Notice } from '../queue/notices';
import { newPerson, noPeople, personKey, type People, type Person, type Who } from '../people/people';
import type { Attempts, Player } from '../queue/player';
import { newQueue, settle, type Queue, type Step } from '../queue/queue';
import { defaultRules } from '../queue/rules';
import { followUp, followUpNow } from './alarm';
import { database, places } from './data';

export type State = { game: Game; queue: Queue };
type SavedResult = Result & { finishedAt: number };

// 참가자 기록은 커서 필요한 변경에서만 읽는다. 읽지 않고 건드리면 이 오류로 알려서 읽은 뒤 처음부터 다시 한다.
class PeopleNeeded extends Error {}

// 한 번에 저장할 변경을 모은다. 저장이 겹쳐 다시 시도하면 처음부터 새로 모은다.
export class Draft {
  players = new Map<string, Partial<Player> | null>();
  results: SavedResult[] = [];
  // 이미 확정한 게임의 기록을 고친다. null이면 지운다.
  fixes = new Map<number, Partial<Pick<Result, 'landing' | 'obstacle'>> & { player?: Who } | null>();
  // 복구 번호를 여러 번 틀려 잠긴 것을 풀 학번
  unlocked = new Set<string>();
  game: Game;
  queue: Queue;
  private current: People | null;

  constructor(readonly state: State, readonly at: number, readonly saved: People | null) {
    this.game = state.game;
    this.queue = state.queue;
    this.current = saved;
  }

  get people(): People {
    if (!this.current) throw new PeopleNeeded();
    return this.current;
  }

  set people(people: People) {
    this.current = people;
  }

  // 돌려준 것이 null이면 그 사람의 기록을 없앤다.
  person(who: Who, update: (person: Person) => Person | null) {
    const { [personKey(who)]: before, ...others } = this.people.list;
    const after = update(before ?? newPerson(who));
    this.people = { ...this.people, list: after ? { ...others, [personKey(after)]: after } : others };
  }

  player(id: string, data: Partial<Player>) {
    this.players.set(id, { ...this.players.get(id), ...data });
  }

  forget(id: string) {
    this.players.set(id, null);
  }

  take(step: Step) {
    this.queue = step.queue;
    step.changes.forEach(({ id, number, name, status, noShows, late }) => {
      this.player(id, { status, noShows });
      const ended = status === 'noShow' || status === 'cancelled' ? status : null;
      if (late || ended) this.person({ number, name }, (person) => ({ ...person, status: ended ?? person.status, noShows: person.noShows + (late ? 1 : 0) }));
    });
  }

  settle() {
    this.take(settle(this.queue, this.at));
  }

  finish(): State {
    if (this.queue !== this.state.queue) this.queue = { ...this.queue, revision: this.state.queue.revision + 1 };
    if (this.current && this.current !== this.saved) this.current = { ...this.current, revision: this.saved!.revision + 1 };
    return { game: this.game, queue: this.queue };
  }

  get newPeople(): People | null {
    return this.current === this.saved ? null : this.current;
  }
}

type Operation<T> = (draft: Draft) => T;
// 저장한 뒤 이어서 할 일. calledUntil은 이 변경으로 누군가 새로 불렸을 때 그 사람의 제한 시각
export type News = { notices: Notice[]; calledUntil: number | null };
type Outcome<T> = { value: T; state: State; people: People | null };
type Pending = { run: Operation<unknown>; done: (outcome: Outcome<never>, news: News | null) => void; fail: (error: unknown) => void };
type Watcher = { onState: (state: State) => void; onError: () => void };
type PeopleWatcher = { onPeople: (people: People) => void; onError: () => void };

type Shared = {
  pending: Pending[];
  saving: boolean;
  watchers: Set<Watcher>;
  latest: State | null;
  stop: (() => void) | null;
  timer: NodeJS.Timeout | undefined;
  people: { watchers: Set<PeopleWatcher>; latest: People | null; stop: (() => void) | null };
  // Firebase를 연결하기 전 미리보기에서만 쓰는 임시 자리. 서버를 껐다 켜면 사라진다.
  memory: { state: State; people: People; players: Map<string, Player>; attempts: Map<string, Attempts> };
};

// 주소마다 코드가 따로 실행될 수 있어서 한 서버 안에서는 이 자리를 함께 쓴다.
export const shared: Shared = ((globalThis as { droneLive?: Shared }).droneLive ??= {
  pending: [], saving: false, watchers: new Set(), latest: null, stop: null, timer: undefined,
  people: { watchers: new Set(), latest: null, stop: null },
  memory: { state: { game: newGame, queue: newQueue }, people: noPeople, players: new Map(), attempts: new Map() },
});

const asGame = (data: unknown): Game => ({ ...newGame, ...(data as Partial<Game> | undefined) });
const asQueue = (data: unknown): Queue => {
  const queue = { ...newQueue, ...(data as Partial<Queue> | undefined) };
  return { ...queue, rules: { ...defaultRules, ...queue.rules } };
};

// 사람마다 필드를 두면 색인 수가 한도를 넘을 수 있어 글 하나로 묶어 저장한다.
const asPeople = (data: unknown): People => {
  const saved = data as { json: string; revision: number } | undefined;
  return saved ? { list: JSON.parse(saved.json), revision: saved.revision } : noPeople;
};

function apply(state: State, people: People | null, operations: Operation<unknown>[]) {
  const draft = new Draft(state, Date.now(), people);
  draft.settle();
  const values = operations.map((run) => {
    const value = run(draft);
    draft.settle();
    return value;
  });
  const next = draft.finish();
  const { turn } = next.queue;
  const news: News = {
    notices: noticesFor(state.queue, next.queue, draft.players),
    calledUntil: turn?.status === 'called' && turn.calledAt !== state.queue.turn?.calledAt ? turn.deadline : null,
  };
  return { draft, next, values, news };
}

async function save(operations: Operation<unknown>[]) {
  const db = database();
  if (!db) {
    const { memory } = shared;
    const { draft, next, values, news } = apply(memory.state, memory.people, operations);
    memory.state = next;
    if (draft.newPeople) {
      memory.people = draft.newPeople;
      publishPeople(memory.people);
    }
    draft.unlocked.forEach((number) => memory.attempts.delete(number));
    draft.players.forEach((data, id) => {
      if (data) memory.players.set(id, { ...memory.players.get(id), ...data } as Player);
      else memory.players.delete(id);
    });
    if (draft.game !== draft.state.game || next.queue !== draft.state.queue) publish(next);
    return { next, values, news, people: memory.people };
  }
  const { game, queue, people, results, players, recovery } = places(db);
  return db.runTransaction(async (transaction) => {
    const [savedGame, savedQueue] = await transaction.getAll(game, queue);
    const state = { game: asGame(savedGame.data()), queue: asQueue(savedQueue.data()) };
    let applied;
    try {
      applied = apply(state, null, operations);
    } catch (error) {
      if (!(error instanceof PeopleNeeded)) throw error;
      applied = apply(state, asPeople((await transaction.get(people)).data()), operations);
    }
    const { draft, next, values, news } = applied;
    const { newPeople } = draft;
    if (newPeople) transaction.set(people, { json: JSON.stringify(newPeople.list), revision: newPeople.revision });
    if (next.game !== draft.state.game) transaction.set(game, next.game);
    if (next.queue !== draft.state.queue) transaction.set(queue, next.queue);
    draft.results.forEach((result) => transaction.set(results.doc(`g${result.number}`), result));
    draft.fixes.forEach((data, number) => {
      const ref = results.doc(`g${number}`);
      if (data) transaction.set(ref, data, { merge: true });
      else transaction.delete(ref);
    });
    draft.unlocked.forEach((number) => transaction.delete(recovery.doc(number)));
    draft.players.forEach((data, id) => {
      if (data) transaction.set(players.doc(id), data, { merge: true });
      else transaction.delete(players.doc(id));
    });
    return { next, values, news, people: newPeople ?? draft.saved };
  });
}

// 한 번 저장하는 동안 들어온 변경은 모아서 다음에 한꺼번에 저장한다. 하나씩 저장하면 서로 기다리느라 몇 초씩 밀린다.
async function savePending() {
  if (shared.saving) return;
  shared.saving = true;
  while (shared.pending.length) {
    const batch = shared.pending;
    shared.pending = [];
    try {
      const { next, values, news, people } = await save(batch.map(({ run }) => run));
      // 함께 저장한 변경의 뒷일은 한 요청만 맡는다.
      batch.forEach(({ done }, index) => done({ value: values[index], state: next, people } as Outcome<never>, index ? null : news));
    } catch (error) {
      batch.forEach(({ fail }) => fail(error));
    }
  }
  shared.saving = false;
}

// 알람과 타이머에서 부를 때는 background를 켠다. 그때는 뒷일까지 끝나야 돌아온다.
export async function change<T>(run: Operation<T>, background = false): Promise<Outcome<T>> {
  const { outcome, news } = await new Promise<{ outcome: Outcome<T>; news: News | null }>((resolve, fail) => {
    shared.pending.push({ run, done: (outcome, news) => resolve({ outcome, news }), fail });
    void savePending();
  });
  if (news && background) await followUpNow(news);
  else if (news) followUp(news);
  return outcome;
}

export const catchUp = (background = false) => change(() => null, background);

export async function readState(): Promise<State> {
  const db = database();
  let state = shared.memory.state;
  if (db) {
    const { game, queue } = places(db);
    const [savedGame, savedQueue] = await db.getAll(game, queue);
    state = { game: asGame(savedGame.data()), queue: asQueue(savedQueue.data()) };
  }
  return settle(state.queue, Date.now()).queue === state.queue ? state : (await catchUp()).state;
}

export async function readPeople(): Promise<People> {
  const db = database();
  if (!db) return shared.memory.people;
  return asPeople((await places(db).people.get()).data());
}

// 참가자 기록과 점수를 모두 지운다. 설정은 남기고 접수는 닫는다.
export async function wipe(): Promise<State> {
  const { state } = await change((draft) => {
    draft.queue = { ...newQueue, rules: draft.queue.rules };
    draft.game = { ...newGame, revision: draft.game.revision + 1 };
    draft.people = { ...draft.people, list: {} };
  });
  const db = database();
  if (db) {
    const { players, results, recovery } = places(db);
    await Promise.all([players, results, recovery].map((collection) => db.recursiveDelete(collection)));
  } else {
    shared.memory.players.clear();
    shared.memory.attempts.clear();
  }
  return state;
}

function publishPeople(people: People) {
  shared.people.latest = people;
  shared.people.watchers.forEach(({ onPeople }) => onPeople(people));
}

function publish(state: State) {
  shared.latest = state;
  shared.watchers.forEach(({ onState }) => onState(state));
  clearTimeout(shared.timer);
  const { turn } = state.queue;
  if (!turn || turn.status === 'scoring' || !shared.watchers.size) return;
  const late = () => void catchUp(true).catch((error) => console.error('catch-up failed', error));
  shared.timer = setTimeout(late, Math.max(0, turn.deadline - Date.now()) + 200);
}

function listen() {
  const db = database();
  if (!db) {
    publish(shared.memory.state);
    return () => {};
  }
  const { game, queue } = places(db);
  const seen: Partial<State> = {};
  const failed = (error: Error) => {
    console.error('live watch failed', error);
    const watchers = [...shared.watchers];
    release();
    watchers.forEach(({ onError }) => onError());
  };
  const update = (part: Partial<State>) => {
    Object.assign(seen, part);
    if (seen.game && seen.queue) publish({ game: seen.game, queue: seen.queue });
  };
  const stops = [
    game.onSnapshot((snapshot) => update({ game: asGame(snapshot.data()) }), failed),
    queue.onSnapshot((snapshot) => update({ queue: asQueue(snapshot.data()) }), failed),
  ];
  return () => stops.forEach((stop) => stop());
}

function release() {
  shared.stop?.();
  clearTimeout(shared.timer);
  shared.stop = null;
  shared.latest = null;
  shared.watchers.clear();
}

// 폰이 백 대여도 저장소는 서버마다 한 번만 지켜본다. 폰마다 따로 보면 무료 읽기 횟수를 금방 다 쓴다.
export function watchState(onState: Watcher['onState'], onError: () => void): () => void {
  const watcher = { onState, onError };
  shared.watchers.add(watcher);
  if (shared.latest) onState(shared.latest);
  shared.stop ??= listen();
  return () => {
    if (shared.watchers.delete(watcher) && !shared.watchers.size) release();
  };
}

function listenPeople() {
  const db = database();
  if (!db) {
    publishPeople(shared.memory.people);
    return () => {};
  }
  return places(db).people.onSnapshot(
    (snapshot) => publishPeople(asPeople(snapshot.data())),
    (error) => {
      console.error('people watch failed', error);
      const watchers = [...shared.people.watchers];
      releasePeople();
      watchers.forEach(({ onError }) => onError());
    },
  );
}

function releasePeople() {
  shared.people.stop?.();
  shared.people.stop = null;
  shared.people.latest = null;
  shared.people.watchers.clear();
}

function watchPeople(onPeople: PeopleWatcher['onPeople'], onError: () => void): () => void {
  const watcher = { onPeople, onError };
  shared.people.watchers.add(watcher);
  if (shared.people.latest) onPeople(shared.people.latest);
  shared.people.stop ??= listenPeople();
  return () => {
    if (shared.people.watchers.delete(watcher) && !shared.people.watchers.size) releasePeople();
  };
}

export type FullState = State & { people: People };

// 줄과 점수에 참가자 기록까지 함께 본다. 순위표와 참가자 탭이 쓴다.
export function watchEverything(onState: (state: FullState) => void, onError: () => void): () => void {
  let state: State | null = null;
  let people: People | null = null;
  const tell = () => state && people && onState({ ...state, people });
  const stops = [
    watchState((next) => {
      state = next;
      tell();
    }, onError),
    watchPeople((next) => {
      people = next;
      tell();
    }, onError),
  ];
  return () => stops.forEach((stop) => stop());
}
