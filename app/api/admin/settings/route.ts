import { NextResponse } from 'next/server';
import { getAdmin } from '@/lib/auth';
import { fail, loggedOut, readBody } from '@/lib/http';
import { change } from '@/lib/live/store';
import { readRules } from '@/lib/queue/rules';

export const maxDuration = 300;

export async function POST(request: Request) {
  if (!(await getAdmin())) return loggedOut();
  const rules = readRules(await readBody(request));
  if (typeof rules === 'string') return fail(rules, 400);
  try {
    const { state } = await change((draft) => {
      draft.queue = { ...draft.queue, rules };
    });
    return NextResponse.json({ view: { ...state.queue, now: Date.now() } });
  } catch (error) {
    console.error('settings save failed', error);
    return fail('설정을 저장하지 못했어요. 다시 눌러 주세요.', 502);
  }
}
