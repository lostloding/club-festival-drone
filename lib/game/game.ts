import { zonePoints, type LandingPoints } from '../board/types';

export type GamePlayer = { id: string; number: string; name: string };

// 줄 없이 심판끼리 연습한 게임은 player가 없다.
export type Result = { number: number; landing: LandingPoints; obstacle: number; player: GamePlayer | null; landingBy: LandingBy | null };
export type LandingBy = 'camera' | 'judge';

export type Game = {
  number: number;
  player: GamePlayer | null;
  landing: LandingPoints | null;
  // 심판이 직접 고른 점수는 카메라가 바꾸지 않는다.
  landingBy: LandingBy | null;
  obstacle: number;
  // 여러 심판이 함께 누르므로, 방금 무엇이 바뀌었는지 서로 볼 수 있게 남긴다.
  change: { text: string; at: number } | null;
  recent: Result[];
  revision: number;
};

export type GameAction =
  | { type: 'obstacle'; number: number; delta: 1 | -1 }
  | { type: 'landing'; number: number; points: LandingPoints | null; by: LandingBy }
  // 심판이 고른 점수를 비우고 다시 카메라에 맡긴다.
  | { type: 'auto'; number: number }
  | { type: 'finish'; number: number };

const RECENT = 5;
const LIMIT = 99;

export const newGame: Game = { number: 1, player: null, landing: null, landingBy: null, obstacle: 0, change: null, recent: [], revision: 0 };

export const total = ({ landing, obstacle }: { landing: number | null; obstacle: number }) => (landing ?? 0) + obstacle;

export const signed = (value: number) => (value > 0 ? `+${value}` : value < 0 ? `−${-value}` : '0');
export const plain = (value: number) => (value < 0 ? `−${-value}` : String(value));

export const landingChoices: LandingPoints[] = [...zonePoints, 0];

export function readAction(body: unknown): GameAction | null {
  const action = body as Partial<Record<'type' | 'number' | 'delta' | 'points' | 'by', unknown>> | null;
  if (!Number.isInteger(action?.number)) return null;
  const number = action!.number as number;
  if (action!.type === 'obstacle' && (action!.delta === 1 || action!.delta === -1)) {
    return { type: 'obstacle', number, delta: action!.delta };
  }
  const points = action!.points as LandingPoints | null;
  if (action!.type === 'landing' && (points === null || landingChoices.includes(points))) {
    return { type: 'landing', number, points, by: action!.by === 'camera' ? 'camera' : 'judge' };
  }
  if (action!.type === 'auto') return { type: 'auto', number };
  if (action!.type === 'finish') return { type: 'finish', number };
  return null;
}

// 바꿀 수 없으면 null. 다른 심판이 이미 다음 게임으로 넘긴 뒤에 늦게 온 점수도 여기서 걸러진다.
export function play(game: Game, action: GameAction, at: number): { game: Game; result: Result | null } | null {
  if (action.number !== game.number) return null;
  const revision = game.revision + 1;

  if (action.type === 'obstacle') {
    const obstacle = game.obstacle + action.delta;
    if (Math.abs(obstacle) > LIMIT) return null;
    return { game: { ...game, obstacle, revision, change: { text: `장애물 ${action.delta > 0 ? '+1' : '−1'}`, at } }, result: null };
  }
  if (action.type === 'landing') {
    const { points, by } = action;
    if (by === 'camera' && (game.landingBy === 'judge' || game.landing === points)) return null;
    const text = points === null ? '착지 점수 지움' : `착지 ${points}점${by === 'camera' ? ' (카메라)' : ''}`;
    return { game: { ...game, landing: points, landingBy: by, revision, change: { text, at } }, result: null };
  }
  if (action.type === 'auto') {
    return { game: { ...game, landing: null, landingBy: null, revision, change: { text: '카메라에 맡김', at } }, result: null };
  }
  if (game.landing === null) return null;
  const result = { number: game.number, landing: game.landing, obstacle: game.obstacle, player: game.player, landingBy: game.landingBy };
  return { game: { ...newGame, number: game.number + 1, recent: [result, ...game.recent].slice(0, RECENT), revision }, result };
}

// 시작 전에 눌러 본 점수가 참가자 점수에 섞이지 않게 비우고 시작한다.
export const seat = (game: Game, player: GamePlayer | null): Game => ({
  ...game, player, landing: null, landingBy: null, obstacle: 0, change: null, revision: game.revision + 1,
});
