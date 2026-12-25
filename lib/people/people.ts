import { total } from '../game/game';
import type { Rules } from '../queue/rules';
import type { Score } from '../queue/queue';

// player는 그 게임을 한 등록 번호. 같은 사람이 다시 줄을 서면 등록은 새로 생긴다.
export type Played = Score & { game: number; at: number; player: string };

// 학번과 이름이 같은 사람마다 하나. 줄에 있는 동안의 상태는 대기열이 알고, 여기에는 마지막에 어떻게 끝났는지만 남긴다.
export type Person = {
  number: string;
  name: string;
  status: 'waiting' | 'done' | 'noShow' | 'cancelled';
  noShows: number;
  scores: Played[];
  // 학번 하나를 막으면 그 학번을 쓴 이름이 모두 막힌다.
  blocked: boolean;
  // 제한에 걸려도 한 번은 줄을 설 수 있다.
  allowed: boolean;
  playerId: string | null;
  joinedAt: number;
};

export type People = { list: Record<string, Person>; revision: number };
export type Who = { number: string; name: string };

export const noPeople: People = { list: {}, revision: 0 };
export const personKey = ({ number, name }: Who) => `${number} ${name}`;

export const newPerson = ({ number, name }: Who): Person => ({
  number, name, status: 'waiting', noShows: 0, scores: [], blocked: false, allowed: false, playerId: null, joinedAt: 0,
});

export const sameNumber = ({ list }: People, number: string) => Object.values(list).filter((person) => person.number === number);

const count = (people: Person[], pick: (person: Person) => number) => people.reduce((sum, person) => sum + pick(person), 0);

export type Barrier = { problem: 'blocked' | 'missed' | 'limit' } | { problem: 'rest'; waitMs: number };

// 줄을 서면 안 되는 까닭. allowed는 운영진이 한 번 봐주기로 해서 넘어갈 수 있다는 뜻
export function barrierFor(people: People, rules: Rules, who: Who, at: number): { barrier: Barrier | null; allowed: boolean } {
  const rows = sameNumber(people, who.number);
  if (rows.some(({ blocked }) => blocked)) return { barrier: { problem: 'blocked' }, allowed: false };
  const mine = rules.sameBy === 'number' ? rows : rows.filter(({ name }) => name === who.name);
  const allowed = mine.some((person) => person.allowed);
  const last = Math.max(0, ...mine.flatMap(({ scores }) => scores.map((score) => score.at)));
  let barrier: Barrier | null = null;
  if (count(mine, ({ noShows }) => noShows) >= rules.noShowLimit) barrier = { problem: 'missed' };
  else if (rules.playLimit && count(mine, ({ scores }) => scores.length) >= rules.playLimit) barrier = { problem: 'limit' };
  else if (last && last + rules.restMs > at) barrier = { problem: 'rest', waitMs: last + rules.restMs - at };
  return { barrier, allowed };
}

export const missesOf = (people: People, rules: Rules, who: Who) =>
  count(rules.sameBy === 'number' ? sameNumber(people, who.number) : sameNumber(people, who.number).filter(({ name }) => name === who.name), ({ noShows }) => noShows);

export type Ranked = { rank: number; person: Person; value: number; plays: number; keys: string[] };

const values = {
  best: (scores: Played[]) => scores.reduce((best, score) => (total(score) > total(best) ? score : best)),
  last: (scores: Played[]) => scores[scores.length - 1],
};

// 막아 둔 사람은 순위에서 뺀다. 학번만 보는 규칙이면 같은 학번의 점수를 한 사람 것으로 모은다.
export function rankPeople({ list }: People, { rankBy, rankTies, sameBy }: Rules): Ranked[] {
  const groups = new Map<string, Person[]>();
  for (const person of Object.values(list)) {
    if (person.blocked || !person.scores.length) continue;
    const key = sameBy === 'number' ? person.number : personKey(person);
    groups.set(key, [...(groups.get(key) ?? []), person]);
  }
  const rows = [...groups.values()].map((group) => {
    const scores = group.flatMap((person) => person.scores).sort((a, b) => a.at - b.at);
    const picked = rankBy === 'sum' ? null : values[rankBy](scores);
    return {
      person: group.reduce((a, b) => (b.joinedAt > a.joinedAt ? b : a)), keys: group.map(personKey), plays: scores.length,
      value: picked ? total(picked) : scores.reduce((sum, score) => sum + total(score), 0),
      at: (picked ?? scores[scores.length - 1]).at,
    };
  });
  rows.sort((a, b) => b.value - a.value || a.at - b.at);
  let rank = 0;
  return rows.map(({ at, ...row }, index) => {
    if (!index || rankTies === 'first' || row.value !== rows[index - 1].value) rank = index + 1;
    return { ...row, rank };
  });
}

// 김민수 -> 김*수, 김수 -> 김*, 남궁민수 -> 남**수
export function maskName(name: string): string {
  const letters = [...name];
  if (letters.length <= 2) return `${letters[0]}*`;
  return `${letters[0]}${'*'.repeat(letters.length - 2)}${letters[letters.length - 1]}`;
}
