import type { Player } from './player';
import { missMeans, type Queue, type Score } from './queue';

// on: 알림을 켠 직후 확인용, near: 곧 차례, called: 내 차례, hurry: 노쇼 1분 전, late: 노쇼로 맨 뒤로(last면 다음 노쇼 때 빠진다), out: 노쇼로 빠짐, result: 점수
export type Notice =
  | { id: string; kind: 'on' | 'called' | 'hurry' | 'out' }
  | { id: string; kind: 'late'; last: boolean }
  | { id: string; kind: 'near'; ahead: number }
  | { id: string; kind: 'result'; score: Score };

const line = ({ turn, waiting }: Queue) => new Map([...(turn ? [turn] : []), ...waiting].map((entry, ahead) => [entry.id, { entry, ahead }]));

// 줄이 바뀌기 전과 뒤를 견줘 알릴 것을 고른다. 여러 일이 한꺼번에 일어나도 사람마다 마지막 상태만 알린다.
export function noticesFor(before: Queue, after: Queue, players: Map<string, Partial<Player> | null>): Notice[] {
  const notices: Notice[] = [];
  const { turn, waiting, rules } = after;
  const old = line(before);

  if (turn?.status === 'called' && turn.calledAt !== before.turn?.calledAt) notices.push({ id: turn.id, kind: 'called' });
  waiting.forEach(({ id, noShows }, index) => {
    const was = old.get(id);
    const ahead = index + (turn ? 1 : 0);
    if (was && noShows > was.entry.noShows) notices.push({ id, kind: 'late', last: missMeans(rules, noShows) !== 'back' });
    else if (was && was.ahead > rules.nearAhead && ahead <= rules.nearAhead) notices.push({ id, kind: 'near', ahead });
  });
  players.forEach((data, id) => {
    if (data?.status === 'noShow') notices.push({ id, kind: 'out' });
    if (data?.result) notices.push({ id, kind: 'result', score: data.result });
  });
  return notices;
}
