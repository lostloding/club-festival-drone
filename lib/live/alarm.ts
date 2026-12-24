import 'server-only';
import { createHash, timingSafeEqual } from 'node:crypto';
import { after } from 'next/server';
import { notify } from '../push/send';
import { derivedKey } from '../secret';
import { catchUp, readState, type News } from './store';

const LONGEST_MS = 240_000;
const HURRY_MS = 60_000;
const sleep = (ms: number) => new Promise((done) => setTimeout(done, ms));

const site = () => {
  const host = process.env.VERCEL_PROJECT_PRODUCTION_URL;
  return host ? `https://${host}` : `http://127.0.0.1:${process.env.PORT ?? 5173}`;
};

// 바깥에서 알람 주소를 마구 불러 서버를 붙잡아 두지 못하게, 서버만 아는 값으로 만든 표시를 함께 보낸다.
const secret = () => createHash('sha256').update(derivedKey('alarm')).digest();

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

const report = (error: unknown) => console.error('follow-up failed', error);

async function waitFor(deadline: number) {
  const hurryAt = deadline - HURRY_MS;
  const until = Date.now() + LONGEST_MS;
  if (Date.now() < hurryAt) {
    if (hurryAt > until) {
      await sleep(LONGEST_MS);
      return passOn(deadline);
    }
    await sleep(hurryAt - Date.now());
    const { turn } = (await readState()).queue;
    if (turn?.status !== 'called' || turn.deadline !== deadline) return;
    await notify([{ id: turn.id, kind: 'hurry' }]);
  }
  if (deadline > until) return passOn(deadline);
  await sleep(Math.max(0, deadline + 500 - Date.now()));
  await catchUp(true);
}

// 아무도 화면을 보고 있지 않아도 제한 시간이 되면 노쇼로 넘긴다. 응답을 보낸 뒤 서버가 그때까지 기다렸다가 처리하고,
// 이어서 불린 사람의 시간은 새 요청에 맡긴다. 이 알람이 끊겨도 다음에 누가 열 때 settle이 빠진 만큼 똑같이 처리한다.
export function setAlarm(deadline: number) {
  after(() => waitFor(deadline).catch(report));
}

export function followUp({ notices, calledUntil }: News) {
  if (notices.length) after(() => notify(notices).catch(report));
  if (calledUntil !== null) setAlarm(calledUntil);
}

export async function followUpNow({ notices, calledUntil }: News) {
  await Promise.all([notify(notices).catch(report), calledUntil !== null && passOn(calledUntil).catch(report)]);
}
