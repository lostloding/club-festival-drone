import { NextResponse } from 'next/server';
import { fail, readBody } from '@/lib/http';
import { numberPattern, RECOVERY_LOCK_MS, RECOVERY_TRIES } from '@/lib/queue/player';
import { recover } from '@/lib/queue/session';

export async function POST(request: Request) {
  const body = (await readBody(request)) as { number?: unknown; code?: unknown } | null;
  const number = typeof body?.number === 'string' ? body.number.replace(/\s/g, '') : '';
  const code = typeof body?.code === 'string' ? body.code.trim() : '';
  if (!numberPattern.test(number) || !/^\d{4}$/.test(code)) return fail('학번과 네 자리 복구 번호를 적어 주세요.', 400);
  const minutes = RECOVERY_LOCK_MS / 60_000;
  try {
    const result = await recover(number, code);
    if (result === 'locked') return fail(`${RECOVERY_TRIES}번 틀려서 ${minutes}분 동안 막았어요. 급하면 운영진에게 말해 주세요.`, 429);
    if (result === 'wrong') return fail(`학번이나 복구 번호가 맞지 않아요. ${RECOVERY_TRIES}번 틀리면 ${minutes}분 동안 막혀요.`, 401);
    return NextResponse.json({ view: result });
  } catch (error) {
    console.error('recover failed', error);
    return fail('연결이 고르지 않아요. 다시 눌러 주세요.', 502);
  }
}
