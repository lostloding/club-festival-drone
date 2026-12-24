import { NextResponse } from 'next/server';
import { getAdmin } from '@/lib/auth';
import { fail, loggedOut, readBody } from '@/lib/http';
import { change, readState } from '@/lib/live/store';
import { notify } from '@/lib/push/send';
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

async function notifyAgain(id: string) {
  const { queue } = await readState();
  const { turn, waiting } = queue;
  const index = waiting.findIndex((entry) => entry.id === id);
  const view = { ...queue, now: Date.now() };
  if (turn?.id !== id && index < 0) return fail('그사이 줄에서 나갔어요.', 409, { view });
  const sent = await notify([turn?.id === id ? { id, kind: 'called' } : { id, kind: 'near', ahead: index + (turn ? 1 : 0) }]);
  return sent ? NextResponse.json({ view, message: '알림을 보냈어요.' }) : fail('알림이 가지 않았어요. 직접 불러 주세요.', 502);
}

export async function POST(request: Request) {
  if (!(await getAdmin())) return loggedOut();
  const action = readQueueAction(await readBody(request));
  if (!action) return fail('알 수 없는 요청이에요.', 400);
  try {
    if (action.type === 'notify') return await notifyAgain(action.id);
    const { value, state } = await change((draft) => manage(draft, action));
    const view = { ...state.queue, now: Date.now() };
    return value ? NextResponse.json({ view }) : fail('그사이 줄이 바뀌어서 반영하지 않았어요. 지금 순서를 확인해 주세요.', 409, { view });
  } catch (error) {
    console.error('queue action failed', error);
    return fail('저장하지 못했어요. 다시 눌러 주세요.', 502);
  }
}
