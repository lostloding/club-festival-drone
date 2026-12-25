import { NextResponse } from 'next/server';
import { getAdmin } from '@/lib/auth';
import { play, readAction, type GameAction } from '@/lib/game/game';
import { fail, loggedOut, readBody } from '@/lib/http';
import { change, readState, type Draft } from '@/lib/live/store';
import { cameraMayScore } from '@/lib/queue/queue';

export const maxDuration = 300;

// 받아들이지 않았으면 이유를 돌려준다.
function playGame(draft: Draft, action: GameAction): string | null {
  const { game, queue } = draft;
  const { turn } = queue;
  if (action.number !== game.number) return '이미 다음 게임으로 넘어가서 반영하지 않았어요.';
  if (action.type === 'finish' && turn?.status === 'called') return `${turn.name}님이 아직 시작하지 않았어요. 시작한 뒤에 확정해 주세요.`;
  if (action.type === 'landing' && action.by === 'camera' && !cameraMayScore(queue, draft.at)) return '게임 시간이 아니라서 카메라 점수를 넣지 않았어요.';
  const next = play(game, action, draft.at);
  if (!next) return action.type === 'finish' ? '착지 점수를 먼저 골라 주세요.' : '더는 바꿀 수 없는 점수예요.';
  draft.game = next.game;
  if (next.result) {
    const { landing, obstacle } = next.result;
    draft.results.push({ ...next.result, finishedAt: draft.at });
    if (turn) {
      draft.player(turn.id, { status: 'done', result: { landing, obstacle } });
      const played = { landing, obstacle, game: next.result.number, at: draft.at, player: turn.id };
      draft.person(turn, (person) => ({ ...person, status: 'done', scores: [...person.scores, played] }));
      draft.queue = { ...queue, turn: null };
    }
  }
  return null;
}

export async function GET() {
  if (!(await getAdmin())) return loggedOut();
  try {
    return NextResponse.json({ view: (await readState()).game });
  } catch (error) {
    console.error('game read failed', error);
    return fail('점수를 불러오지 못했어요.', 502);
  }
}

export async function POST(request: Request) {
  if (!(await getAdmin())) return loggedOut();
  const action = readAction(await readBody(request));
  if (!action) return fail('알 수 없는 요청이에요.', 400);
  try {
    const { value: message, state } = await change((draft) => playGame(draft, action));
    return message ? fail(message, 409, { view: state.game }) : NextResponse.json({ view: state.game });
  } catch (error) {
    console.error('game action failed', error);
    return fail('점수를 저장하지 못했어요. 다시 눌러 주세요.', 502);
  }
}
