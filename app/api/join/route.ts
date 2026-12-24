import { NextResponse } from 'next/server';
import { fail, readBody } from '@/lib/http';
import { setAlarm } from '@/lib/live/alarm';
import { readPerson } from '@/lib/queue/player';
import { joinLine } from '@/lib/queue/session';

export const maxDuration = 300;

const problems = {
  already: '이 폰으로 이미 줄을 서 있어요.',
  duplicate: '이 학번은 이미 줄을 서 있어요. 본인이라면 복구 번호로 이어서 볼 수 있어요.',
  closed: '지금은 접수를 받지 않아요.',
  full: '줄이 가득 찼어요. 조금 뒤에 다시 해 주세요.',
};

export async function POST(request: Request) {
  const body = await readBody(request);
  const person = readPerson(body);
  if (!person) return fail('학번은 숫자 3~10자리, 이름은 두 글자 이상으로 적어 주세요.', 400);
  if ((body as { agreed?: unknown }).agreed !== true) return fail('개인정보 안내에 동의해야 줄을 설 수 있어요.', 400);
  try {
    const { problem, view, calledUntil } = await joinLine(person);
    setAlarm(calledUntil);
    return problem ? fail(problems[problem], 409, { problem, view }) : NextResponse.json({ view });
  } catch (error) {
    console.error('join failed', error);
    return fail('줄을 서지 못했어요. 다시 눌러 주세요.', 502);
  }
}
