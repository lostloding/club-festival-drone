import { NextResponse } from 'next/server';
import { getAdmin } from '@/lib/auth';
import { fail, loggedOut, readBody } from '@/lib/http';
import { setAlarm } from '@/lib/live/alarm';
import { change, readState } from '@/lib/live/store';
import { manage } from '@/lib/queue/actions';
import { readQueueAction } from '@/lib/queue/queue';

export const maxDuration = 300;

export async function GET() {
  if (!(await getAdmin())) return loggedOut();
  try {
    return NextResponse.json({ view: { ...(await readState()).queue, now: Date.now() } });
  } catch (error) {
    console.error('queue read failed', error);
    return fail('대기열을 불러오지 못했어요.', 502);
  }
}

export async function POST(request: Request) {
  if (!(await getAdmin())) return loggedOut();
  const action = readQueueAction(await readBody(request));
  if (!action) return fail('알 수 없는 요청이에요.', 400);
  try {
    const { value, state, calledUntil } = await change((draft) => manage(draft, action));
    setAlarm(calledUntil);
    const view = { ...state.queue, now: Date.now() };
    return value ? NextResponse.json({ view }) : fail('그사이 줄이 바뀌어서 반영하지 않았어요. 지금 순서를 확인해 주세요.', 409, { view });
  } catch (error) {
    console.error('queue action failed', error);
    return fail('저장하지 못했어요. 다시 눌러 주세요.', 502);
  }
}
