import { NextResponse } from 'next/server';
import { getAdmin } from '@/lib/auth';
import { readAction } from '@/lib/game/game';
import { playGame, readGame } from '@/lib/game/store';

const fail = (message: string, status: number) => NextResponse.json({ message }, { status });
const loggedOut = () => fail('로그인이 끝났어요. 다시 로그인해 주세요.', 401);

export async function GET() {
  if (!(await getAdmin())) return loggedOut();
  try {
    return NextResponse.json({ game: await readGame() });
  } catch (error) {
    console.error('game read failed', error);
    return fail('점수를 불러오지 못했어요.', 502);
  }
}

export async function POST(request: Request) {
  if (!(await getAdmin())) return loggedOut();
  const action = readAction(await request.json().catch(() => null));
  if (!action) return fail('알 수 없는 요청이에요.', 400);
  try {
    const { game, accepted } = await playGame(action);
    if (accepted) return NextResponse.json({ game });
    const message =
      action.number !== game.number ? '이미 다음 게임으로 넘어가서 반영하지 않았어요.'
      : action.type === 'finish' ? '착지 점수를 먼저 골라 주세요.'
      : '더는 바꿀 수 없는 점수예요.';
    return NextResponse.json({ game, message }, { status: 409 });
  } catch (error) {
    console.error('game action failed', error);
    return fail('점수를 저장하지 못했어요. 다시 눌러 주세요.', 502);
  }
}
