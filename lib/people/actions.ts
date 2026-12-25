import 'server-only';
import type { LandingPoints } from '../board/types';
import { landingChoices } from '../game/game';
import type { Draft } from '../live/store';
import { readPerson } from '../queue/player';
import { isInLine, remove, rename } from '../queue/queue';
import { personKey, sameNumber, type Person, type Who } from './people';

export type PeopleAction = { id: string } & (
  | { type: 'block'; blocked: boolean }
  | { type: 'allow'; allowed: boolean }
  | { type: 'code' }
  | ({ type: 'edit' } & Who)
  | { type: 'score'; game: number; landing: LandingPoints; obstacle: number }
  | { type: 'unscore'; game: number }
);

export function readPeopleAction(body: unknown): PeopleAction | null {
  const action = (body ?? {}) as Record<string, unknown>;
  const { type, id, game } = action;
  if (typeof id !== 'string') return null;
  if (type === 'block' && typeof action.blocked === 'boolean') return { type, id, blocked: action.blocked };
  if (type === 'allow' && typeof action.allowed === 'boolean') return { type, id, allowed: action.allowed };
  if (type === 'code') return { type, id };
  if (type === 'edit') {
    const who = readPerson(body);
    return who && { type, id, ...who };
  }
  if (!Number.isInteger(game)) return null;
  if (type === 'unscore') return { type, id, game: game as number };
  const landing = action.landing as LandingPoints;
  const obstacle = action.obstacle as number;
  if (type === 'score' && landingChoices.includes(landing) && Number.isInteger(obstacle) && Math.abs(obstacle) <= 99) return { type, id, game: game as number, landing, obstacle };
  return null;
}

// 같은 사람인데 이름이나 학번을 잘못 적어 둘로 나뉜 기록을 하나로 모은다.
const merge = (a: Person, b: Person, inLine: (person: Person) => boolean): Person => {
  // 줄에 있는 쪽의 등록을 이어 간다.
  const kept = inLine(a) || (!inLine(b) && a.joinedAt > b.joinedAt) ? a : b;
  return {
    ...kept, scores: [...a.scores, ...b.scores].sort((x, y) => x.at - y.at), noShows: a.noShows + b.noShows,
    blocked: a.blocked || b.blocked, allowed: a.allowed || b.allowed,
  };
};

function edit(draft: Draft, person: Person, who: Who): string | null {
  const { playerId } = person;
  const key = personKey(person);
  if (personKey(who) === key) return null;
  const { queue, people, game } = draft;
  const line = [queue.turn, ...queue.waiting];
  const isLined = (row: Person) => row.playerId !== null && line.some((entry) => entry?.id === row.playerId);
  const inLine = isLined(person);
  const target = people.list[personKey(who)];
  if (inLine && who.number !== person.number && isInLine(queue, who.number)) return '그 학번으로 이미 줄을 선 사람이 있어요.';

  const { [key]: _, ...others } = people.list;
  const moved = { ...person, ...who };
  draft.people = { ...people, list: { ...others, [personKey(who)]: target ? merge(target, moved, isLined) : moved } };
  if (inLine) draft.queue = rename(queue, playerId!, who);
  if (playerId) draft.player(playerId, who);
  const games = new Set(person.scores.map((score) => score.game));
  games.forEach((number) => draft.fixes.set(number, { player: who }));
  const isMine = (player: { id: string } | null) => player && player.id === playerId;
  if (isMine(game.player) || game.recent.some(({ number }) => games.has(number))) {
    draft.game = {
      ...game, revision: game.revision + 1, player: isMine(game.player) ? { ...game.player!, ...who } : game.player,
      recent: game.recent.map((result) => (games.has(result.number) && result.player ? { ...result, player: { ...result.player, ...who } } : result)),
    };
  }
  return null;
}

// 안 되면 이유를 돌려준다.
export function managePeople(draft: Draft, action: PeopleAction, code: string): string | null {
  const person = draft.people.list[action.id];
  if (!person) return '그사이 기록이 바뀌었어요. 다시 찾아 주세요.';

  switch (action.type) {
    case 'block': {
      sameNumber(draft.people, person.number).forEach((row) => draft.person(row, (saved) => ({ ...saved, blocked: action.blocked })));
      const { turn, waiting } = draft.queue;
      const entry = [...waiting, ...(turn?.status === 'called' ? [turn] : [])].find(({ number }) => number === person.number);
      const step = action.blocked && entry && remove(draft.queue, entry.id);
      if (step) draft.take(step);
      return null;
    }
    case 'allow':
      draft.person(person, (saved) => ({ ...saved, allowed: action.allowed }));
      return null;
    case 'code':
      if (!person.playerId) return '폰에서 정보를 지운 사람이라 복구 번호가 없어요. 다시 줄을 서면 새로 생겨요.';
      draft.player(person.playerId, { code });
      draft.unlocked.add(person.number);
      return null;
    case 'edit':
      return edit(draft, person, { number: action.number, name: action.name });
    case 'score':
    case 'unscore': {
      const score = person.scores.find(({ game }) => game === action.game);
      if (!score) return '그사이 기록이 바뀌었어요. 다시 확인해 주세요.';
      const fixed = action.type === 'score' ? { landing: action.landing, obstacle: action.obstacle } : null;
      draft.person(person, (saved) => ({
        ...saved, scores: fixed ? saved.scores.map((row) => (row === score ? { ...row, ...fixed } : row)) : saved.scores.filter((row) => row !== score),
      }));
      draft.fixes.set(action.game, fixed);
      // 그 사람 폰에 떠 있는 결과도 맞춘다. 고친 점수는 알림으로도 간다.
      if (fixed && person.playerId === score.player) draft.player(score.player, { result: fixed });
      const { game } = draft;
      if (game.recent.some(({ number }) => number === action.game)) {
        const recent = fixed ? game.recent.map((row) => (row.number === action.game ? { ...row, ...fixed } : row)) : game.recent.filter(({ number }) => number !== action.game);
        draft.game = { ...game, recent, revision: game.revision + 1 };
      }
      return null;
    }
  }
}
