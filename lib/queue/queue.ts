import type { LandingPoints } from '../board/types';
import { defaultRules, type Rules } from './rules';

export type Entry = { id: string; number: string; name: string; noShows: number; push?: boolean };

// 호출된 사람부터 게임 중인 사람까지는 이 한 자리에만 들어가므로 동시에 두 명이 될 수 없다.
// deadline은 부르는 중이면 노쇼가 되는 시각, 시작한 뒤에는 게임이 끝나는 시각. goAt은 카운트다운이 끝나는 시각.
export type Turn = Entry & { status: 'called' | 'playing' | 'scoring'; calledAt: number; deadline: number; goAt: number | null };

// paused면 다음 사람을 부르지 않는다. 하던 게임은 끝까지 한다.
export type Queue = { open: boolean; paused: boolean; turn: Turn | null; waiting: Entry[]; rules: Rules; revision: number };

export type PlayerStatus = 'waiting' | 'called' | 'playing' | 'scoring' | 'done' | 'noShow' | 'cancelled';
export type Score = { landing: LandingPoints; obstacle: number };
// late는 방금 노쇼가 된 사람
export type Change = { id: string; number: string; name: string; status: PlayerStatus; noShows: number; late: boolean };
export type Step = { queue: Queue; changes: Change[] };

export const newQueue: Queue = { open: false, paused: false, turn: null, waiting: [], rules: defaultRules, revision: 0 };

const entry = ({ id, number, name, noShows, push = false }: Entry): Entry => ({ id, number, name, noShows, push });
const change = ({ id, number, name, noShows }: Entry, status: PlayerStatus, late = false): Change => ({ id, number, name, status, noShows, late });

// 다음에 또 놓치면 어떻게 되는지
export const missMeans = (rules: Rules, noShows: number): 'back' | 'out' | 'ban' => (noShows + 1 >= rules.noShowLimit ? 'ban' : rules.noShowTo);

function call(queue: Queue, next: Entry, at: number): Step {
  const turn: Turn = { ...entry(next), status: 'called', calledAt: at, deadline: at + queue.rules.noShowMs, goAt: null };
  const waiting = queue.waiting.filter(({ id }) => id !== next.id);
  return { queue: { ...queue, turn, waiting }, changes: [change(next, 'called')] };
}

// 지금 시각까지 일어났어야 할 노쇼와 호출, 게임 끝을 차례대로 적용한다. 한참 뒤에 불러도 제때 처리한 것과 결과가 같다.
export function settle(queue: Queue, now: number): Step {
  const changes: Change[] = [];
  let at = now;
  for (;;) {
    const { turn, waiting, rules } = queue;
    if (turn?.status === 'called' && turn.deadline <= now) {
      at = turn.deadline;
      const late = { ...entry(turn), noShows: turn.noShows + 1 };
      const out = missMeans(rules, turn.noShows) !== 'back';
      changes.push(change(late, out ? 'noShow' : 'waiting', true));
      queue = { ...queue, turn: null, waiting: out ? waiting : [...waiting, late] };
    } else if (turn?.status === 'playing' && turn.deadline <= now) {
      changes.push(change(turn, 'scoring'));
      queue = { ...queue, turn: { ...turn, status: 'scoring' } };
    } else if (!turn && waiting.length && !queue.paused) {
      const step = call(queue, waiting[0], at);
      changes.push(...step.changes);
      queue = step.queue;
    } else {
      return { queue, changes };
    }
  }
}

export const isInLine = (queue: Queue, number: string) =>
  queue.turn?.number === number || queue.waiting.some((waiting) => waiting.number === number);

export type JoinProblem = 'closed' | 'full' | 'duplicate';

export function join(queue: Queue, next: Entry): Step | JoinProblem {
  if (isInLine(queue, next.number)) return 'duplicate';
  if (!queue.open) return 'closed';
  if (queue.waiting.length >= queue.rules.maxWaiting) return 'full';
  return { queue: { ...queue, waiting: [...queue.waiting, next] }, changes: [change(next, 'waiting')] };
}

export function start(queue: Queue, id: string, at: number): Step | null {
  const { turn } = queue;
  if (turn?.id !== id || turn.status !== 'called') return null;
  const goAt = at + queue.rules.countdownMs;
  return { queue: { ...queue, turn: { ...turn, status: 'playing', goAt, deadline: goAt + queue.rules.gameMs } }, changes: [change(turn, 'playing')] };
}

export function end(queue: Queue, id: string, at: number): Step | null {
  const { turn } = queue;
  if (turn?.id !== id || turn.status !== 'playing') return null;
  return { queue: { ...queue, turn: { ...turn, status: 'scoring', deadline: at } }, changes: [change(turn, 'scoring')] };
}

// 드론이 멈춘 것을 알아보는 데 1초 남짓 걸리므로, 끝나기 직전에 내린 착지는 조금 늦게 와도 받는다.
const LANDING_GRACE_MS = 3000;

// 카메라가 점수를 넣어도 되는 때. 줄 선 사람 없이 연습할 때는 시간 제한이 없다.
export function cameraMayScore({ turn }: Queue, at: number): boolean {
  if (!turn) return true;
  if (turn.status === 'called' || at < turn.goAt!) return false;
  return at <= turn.deadline + LANDING_GRACE_MS;
}

export function setPush(queue: Queue, id: string, push: boolean): Queue {
  const update = <T extends Entry>(entry: T): T => (entry.id === id && Boolean(entry.push) !== push ? { ...entry, push } : entry);
  const turn = queue.turn && update(queue.turn);
  const waiting = queue.waiting.map(update);
  return turn === queue.turn && waiting.every((entry, index) => entry === queue.waiting[index]) ? queue : { ...queue, turn, waiting };
}

export function remove(queue: Queue, id: string): Step | null {
  const gone = queue.turn?.id === id ? queue.turn : queue.waiting.find((waiting) => waiting.id === id);
  if (!gone) return null;
  const turn = gone === queue.turn ? null : queue.turn;
  return { queue: { ...queue, turn, waiting: queue.waiting.filter((waiting) => waiting !== gone) }, changes: [change(gone, 'cancelled')] };
}

// 노쇼로 세지 않고 맨 뒤로 보낸다. 기다리는 사람이 없으면 같은 사람을 다시 부르게 되므로 받지 않는다.
export function skip(queue: Queue, id: string): Step | null {
  const { turn, waiting } = queue;
  if (turn?.id !== id || turn.status !== 'called' || !waiting.length) return null;
  return { queue: { ...queue, turn: null, waiting: [...waiting, entry(turn)] }, changes: [change(turn, 'waiting')] };
}

export function move(queue: Queue, id: string, by: 1 | -1): Step | null {
  const from = queue.waiting.findIndex((waiting) => waiting.id === id);
  const to = from + by;
  if (from < 0 || to < 0 || to >= queue.waiting.length) return null;
  const waiting = [...queue.waiting];
  [waiting[from], waiting[to]] = [waiting[to], waiting[from]];
  return { queue: { ...queue, waiting }, changes: [] };
}

// 게임을 시작했으면 바로 다음 차례로 올리고, 아직 시작 전이면 지금 불린 사람을 한 칸 뒤로 물리고 바로 부른다.
export function callNow(queue: Queue, id: string, at: number): Step | null {
  const next = queue.waiting.find((waiting) => waiting.id === id);
  if (!next) return null;
  const { turn, paused } = queue;
  if (paused && !turn) return null;
  const others = queue.waiting.filter((waiting) => waiting !== next);
  if (turn && turn.status !== 'called') return { queue: { ...queue, waiting: [next, ...others] }, changes: [] };
  const step = call({ ...queue, waiting: turn ? [entry(turn), ...others] : others }, next, at);
  return turn ? { ...step, changes: [change(turn, 'waiting'), ...step.changes] } : step;
}

// 멈추면 아직 시작하지 않은 사람은 맨 앞으로 돌아가고, 다시 열 때 시간을 새로 준다.
export function pause(queue: Queue, paused: boolean): Step {
  const { turn, waiting } = queue;
  if (!paused || turn?.status !== 'called') return { queue: { ...queue, paused }, changes: [] };
  return { queue: { ...queue, paused, turn: null, waiting: [entry(turn), ...waiting] }, changes: [change(turn, 'waiting')] };
}

export function rename(queue: Queue, id: string, who: { number: string; name: string }): Queue {
  const update = <T extends Entry>(entry: T): T => (entry.id === id ? { ...entry, ...who } : entry);
  return { ...queue, turn: queue.turn && update(queue.turn), waiting: queue.waiting.map(update) };
}

export type QueueAction =
  | { type: 'open'; open: boolean }
  | { type: 'pause'; paused: boolean }
  | { type: 'move'; id: string; by: 1 | -1 }
  | { type: 'call' | 'skip' | 'start' | 'end' | 'remove' | 'notify'; id: string };

export function readQueueAction(body: unknown): QueueAction | null {
  const action = body as Partial<Record<'type' | 'open' | 'paused' | 'id' | 'by', unknown>> | null;
  if (action?.type === 'open' && typeof action.open === 'boolean') return { type: 'open', open: action.open };
  if (action?.type === 'pause' && typeof action.paused === 'boolean') return { type: 'pause', paused: action.paused };
  if (typeof action?.id !== 'string') return null;
  const { type, id, by } = action;
  if (type === 'move' && (by === 1 || by === -1)) return { type, id: id as string, by };
  if (type === 'call' || type === 'skip' || type === 'start' || type === 'end' || type === 'remove' || type === 'notify') return { type, id: id as string };
  return null;
}
