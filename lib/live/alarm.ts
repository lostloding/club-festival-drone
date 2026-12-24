import 'server-only';
import { createHash, randomUUID, timingSafeEqual } from 'node:crypto';
import { after } from 'next/server';
import { catchUp } from './store';

const LONGEST_MS = 240_000;
const sleep = (ms: number) => new Promise((done) => setTimeout(done, ms));

const site = () => {
  const host = process.env.VERCEL_PROJECT_PRODUCTION_URL;
  return host ? `https://${host}` : `http://127.0.0.1:${process.env.PORT ?? 5173}`;
};

// 바깥에서 알람 주소를 마구 불러 서버를 붙잡아 두지 못하게, 서버만 아는 값으로 만든 표시를 함께 보낸다.
const key = process.env.FIREBASE_SERVICE_ACCOUNT || randomUUID();
const secret = () => createHash('sha256').update(`alarm:${key}`).digest();

export function isAlarm(request: Request) {
  const given = Buffer.from(request.headers.get('x-alarm') ?? '', 'hex');
  const expected = secret();
  return given.length === expected.length && timingSafeEqual(given, expected);
}

async function passOn(deadline: number) {
  await fetch(`${site()}/api/alarm`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'x-alarm': secret().toString('hex') },
    body: JSON.stringify({ deadline }),
    signal: AbortSignal.timeout(10_000),
  });
}

// 아무도 화면을 보고 있지 않아도 제한 시간이 되면 노쇼로 넘긴다. 응답을 보낸 뒤 서버가 그때까지 기다렸다가 처리하고,
// 이어서 불린 사람의 시간은 새 요청에 맡긴다. 이 알람이 끊겨도 다음에 누가 열 때 settle이 빠진 만큼 똑같이 처리한다.
export function setAlarm(deadline: number | null) {
  if (deadline === null) return;
  after(async () => {
    try {
      await sleep(Math.min(LONGEST_MS, Math.max(0, deadline - Date.now()) + 500));
      if (Date.now() < deadline) return await passOn(deadline);
      const { turn } = (await catchUp()).state.queue;
      // 그 사이 누가 직접 다음 사람을 불렀다면 그 요청이 알람을 새로 맞췄다.
      if (turn?.status === 'called' && turn.calledAt >= deadline) await passOn(turn.deadline);
    } catch (error) {
      console.error('alarm failed', error);
    }
  });
}
