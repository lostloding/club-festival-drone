import { NextResponse } from 'next/server';
import { fail } from '@/lib/http';
import { setAlarm } from '@/lib/live/alarm';
import { change } from '@/lib/live/store';
import { startTurn } from '@/lib/queue/actions';
import { currentPlayer, currentView, forgetMe, freshView } from '@/lib/queue/session';

export const maxDuration = 300;

const failed = (error: unknown) => {
  console.error('player request failed', error);
  return fail('연결이 고르지 않아요. 다시 눌러 주세요.', 502);
};

export async function GET() {
  try {
    return NextResponse.json({ view: await currentView() });
  } catch (error) {
    return failed(error);
  }
}

// 참가자가 자기 차례에 시작을 누른다.
export async function POST() {
  try {
    const session = await currentPlayer();
    if (!session) return fail('이 폰의 등록 정보를 찾지 못했어요. 학번과 복구 번호로 이어 주세요.', 401);
    const { value, state, calledUntil } = await change((draft) => startTurn(draft, session.id));
    setAlarm(calledUntil);
    const view = await freshView(state, session);
    return value ? NextResponse.json({ view }) : fail('지금은 시작할 수 없어요. 화면의 순서를 확인해 주세요.', 409, { view });
  } catch (error) {
    return failed(error);
  }
}

export async function DELETE() {
  try {
    const { playing, view, calledUntil } = await forgetMe();
    setAlarm(calledUntil);
    return playing ? fail('게임이 끝난 뒤에 지울 수 있어요.', 409, { view }) : NextResponse.json({ view });
  } catch (error) {
    return failed(error);
  }
}
