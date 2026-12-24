import { readBody } from '@/lib/http';
import { isAlarm, setAlarm } from '@/lib/live/alarm';

export const maxDuration = 300;

export async function POST(request: Request) {
  if (!isAlarm(request)) return new Response(null, { status: 401 });
  const { deadline } = ((await readBody(request)) ?? {}) as { deadline?: unknown };
  if (typeof deadline !== 'number') return new Response(null, { status: 400 });
  setAlarm(deadline);
  return new Response(null, { status: 202 });
}
