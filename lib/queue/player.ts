import type { PlayerStatus, Queue, Score } from './queue';

export type Player = {
  number: string;
  name: string;
  code: string;
  tokens: string[];
  status: PlayerStatus;
  noShows: number;
  result: Score | null;
  createdAt: number;
};

export type Me = {
  status: PlayerStatus;
  number: string;
  name: string;
  code: string;
  noShows: number;
  // 지금 하는 사람까지 넣은 앞사람 수
  ahead: number;
  deadline: number | null;
  result: Score | null;
};

export type PlayerView = { revision: number; now: number; open: boolean; waiting: number; noShowMs: number; noShowLimit: number; me: Me | null };

export const isActive = (status: PlayerStatus) => status === 'waiting' || status === 'called' || status === 'playing';

export function playerView(queue: Queue, id: string | null, player: Player | null, now: number): PlayerView {
  const { turn, waiting, rules } = queue;
  const shared = {
    revision: queue.revision, now, open: queue.open, waiting: waiting.length + (turn ? 1 : 0),
    noShowMs: rules.noShowMs, noShowLimit: rules.noShowLimit,
  };
  if (!player) return { ...shared, me: null };
  const { number, name, code, result } = player;
  const me = { number, name, code, result, ahead: 0, deadline: null };
  if (turn?.id === id) {
    return { ...shared, me: { ...me, status: turn.status, noShows: turn.noShows, deadline: turn.status === 'called' ? turn.deadline : null } };
  }
  const index = waiting.findIndex((entry) => entry.id === id);
  if (index >= 0) return { ...shared, me: { ...me, status: 'waiting', noShows: waiting[index].noShows, ahead: index + (turn ? 1 : 0) } };
  return { ...shared, me: { ...me, status: isActive(player.status) ? 'cancelled' : player.status, noShows: player.noShows } };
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
