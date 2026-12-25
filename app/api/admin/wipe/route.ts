import { NextResponse } from 'next/server';
import { getAdmin } from '@/lib/auth';
import { fail, loggedOut, readBody } from '@/lib/http';
import { wipe } from '@/lib/live/store';

export const maxDuration = 300;

export async function POST(request: Request) {
  if (!(await getAdmin())) return loggedOut();
  const { confirm } = ((await readBody(request)) ?? {}) as { confirm?: unknown };
  if (confirm !== '모두 삭제') return fail('확인 글자가 맞지 않아서 지우지 않았어요.', 400);
  try {
    const { queue } = await wipe();
    return NextResponse.json({ view: { ...queue, now: Date.now() } });
  } catch (error) {
    console.error('wipe failed', error);
    return fail('일부가 지워지지 않았을 수 있어요. 한 번 더 눌러 주세요.', 502);
  }
}
