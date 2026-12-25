import type { LandingPoints } from '../board/types';
import type { State } from '../live/store';
import type { Place } from '../people/board';
import type { Subscription } from '../push/subscription';
import { missMeans, type PlayerStatus, type Score } from './queue';
import type { Rules } from './rules';

export type Player = {
  number: string;
  name: string;
  code: string;
  tokens: string[];
  status: PlayerStatus;
  noShows: number;
  result: Score | null;
  createdAt: number;
  // 이 폰이 순서를 기억하는 마지막 시각
  keepUntil?: number;
  // 알림을 켠 폰들
  push?: Subscription[];
};

export type Me = {
  status: PlayerStatus;
  number: string;
  name: string;
  code: string;
  noShows: number;
  // 또 놓치면 맨 뒤로 가는지, 줄에서 빠지는지, 다시 설 수도 없는지
  miss: ReturnType<typeof missMeans>;
  // 노쇼가 쌓여 더는 줄을 설 수 없다.
  barred: boolean;
  // 지금 하는 사람까지 넣은 앞사람 수
  ahead: number;
  // 부르는 중이면 시작해야 하는 시각, 게임을 시작했으면 끝나는 시각
  deadline: number | null;
  goAt: number | null;
  // 게임하는 동안 바뀌고 있는 점수. 심판이 확정한 점수는 result에 있다.
  live: { landing: LandingPoints | null; obstacle: number } | null;
  result: Score | null;
  place: Place | null;
};

export type PlayerView = {
  revision: number; now: number; open: boolean; paused: boolean; waiting: number; rankOpen: boolean; me: Me | null;
} & Pick<Rules, 'nearAhead' | 'noShowMs' | 'numberDigits' | 'gradeFirst'>;

export const isActive = (status: PlayerStatus) => status === 'waiting' || status === 'called' || status === 'playing' || status === 'scoring';

export function playerView({ game, queue }: State, id: string | null, player: Player | null, now: number, place: Place | null = null): PlayerView {
  const { turn, waiting, rules } = queue;
  const shared = {
    // 둘 다 늘기만 하므로 더해도 새 내용일수록 크다.
    revision: queue.revision + game.revision, now, open: queue.open, paused: queue.paused, waiting: waiting.length + (turn ? 1 : 0),
    nearAhead: rules.nearAhead, noShowMs: rules.noShowMs, numberDigits: rules.numberDigits, gradeFirst: rules.gradeFirst, rankOpen: rules.rankOpen,
  };
  if (!player) return { ...shared, me: null };
  const { number, name, code, result } = player;
  const miss = (noShows: number) => ({ noShows, miss: missMeans(rules, noShows), barred: noShows >= rules.noShowLimit });
  // 운영진이 고친 이름은 줄에 먼저 반영된다.
  const who = (entry: { number: string; name: string }) => ({ number: entry.number, name: entry.name });
  const me = { number, name, code, result, ahead: 0, deadline: null, goAt: null, live: null, place };
  if (turn?.id === id) {
    const live = turn.status === 'called' ? null : { landing: game.landing, obstacle: game.obstacle };
    return { ...shared, me: { ...me, ...who(turn), status: turn.status, ...miss(turn.noShows), deadline: turn.deadline, goAt: turn.goAt, live } };
  }
  const index = waiting.findIndex((entry) => entry.id === id);
  if (index >= 0) return { ...shared, me: { ...me, ...who(waiting[index]), status: 'waiting', ...miss(waiting[index].noShows), ahead: index + (turn ? 1 : 0) } };
  return { ...shared, me: { ...me, status: isActive(player.status) ? 'cancelled' : player.status, ...miss(player.noShows) } };
}

export function readPerson(body: unknown): { number: string; name: string } | null {
  const { number, name } = (body ?? {}) as { number?: unknown; name?: unknown };
  if (typeof number !== 'string' || typeof name !== 'string') return null;
  const person = { number: number.replace(/\s/g, ''), name: name.normalize('NFC').trim().replace(/\s+/g, ' ') };
  return numberPattern.test(person.number) && /^[\p{L}][\p{L} .'’-]{1,19}$/u.test(person.name) ? person : null;
}

export const numberPattern = /^\d{3,10}$/;

export const RECOVERY_TRIES = 5;
export const RECOVERY_LOCK_MS = 10 * 60_000;
export type Attempts = { failed: number; lockedUntil: number };

export type Recovery = { attempts: Attempts | null; id: string | null; locked: boolean };

// 학번이 없을 때와 번호가 틀렸을 때를 똑같이 세서, 어떤 학번이 줄을 섰는지 알아낼 수 없게 한다.
export function tryRecovery(attempts: Attempts | null, players: (Player & { id: string })[], code: string, now: number): Recovery {
  if (attempts && attempts.lockedUntil > now) return { attempts, id: null, locked: true };
  const latest = [...players].sort((a, b) => b.createdAt - a.createdAt)[0];
  if (latest && latest.code === code) return { attempts: null, id: latest.id, locked: false };
  const failed = (attempts?.failed ?? 0) + 1;
  const locked = failed >= RECOVERY_TRIES;
  return { attempts: locked ? { failed: 0, lockedUntil: now + RECOVERY_LOCK_MS } : { failed, lockedUntil: 0 }, id: null, locked };
}
