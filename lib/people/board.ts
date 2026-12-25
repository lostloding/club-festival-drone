import type { Rules } from '../queue/rules';
import { maskName, personKey, rankPeople, type People, type Who } from './people';

export type BoardRow = { rank: number; number: string; name: string; value: number; mine: boolean };
export type BoardView = { revision: number; open: boolean; by: Rules['rankBy']; rows: BoardRow[]; people: number };

// 누구나 보는 순위표. 이름은 여기서 가린 뒤에 내보내고, 내 순위가 표 밖이면 맨 아래에 따로 붙인다.
export function boardView(people: People, rules: Rules, queueRevision: number, me: Who | null): BoardView {
  const shared = { revision: people.revision + queueRevision, open: rules.rankOpen, by: rules.rankBy };
  if (!rules.rankOpen) return { ...shared, rows: [], people: 0 };
  const key = me && personKey(me);
  const all = rankPeople(people, rules).map(({ rank, value, keys, person }) => ({
    rank, value, number: person.number, name: maskName(person.name), mine: key !== null && keys.includes(key),
  }));
  return { ...shared, rows: all.filter(({ mine }, index) => index < rules.rankShown || mine), people: all.length };
}

export type Place = { rank: number; people: number };

export function placeOf(people: People, rules: Rules, who: Who): Place | null {
  if (!rules.rankOpen) return null;
  const all = rankPeople(people, rules);
  const mine = all.find(({ keys }) => keys.includes(personKey(who)));
  return mine ? { rank: mine.rank, people: all.length } : null;
}
