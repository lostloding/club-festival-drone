import { NextResponse } from 'next/server';
import { fail, readBody } from '@/lib/http';
import { readPerson } from '@/lib/queue/player';
import { numberHint } from '@/lib/queue/rules';
import { joinLine, type Refusal } from '@/lib/queue/session';

export const maxDuration = 300;

function explain(refusal: Refusal): string {
  switch (refusal.problem) {
    case 'already': return '이 폰으로 이미 줄을 서 있어요.';
    case 'duplicate': return '이 학번은 이미 줄을 서 있어요. 본인이라면 복구 번호로 이어서 볼 수 있어요.';
    case 'closed': return '지금은 접수를 받지 않아요.';
    case 'full': return '줄이 가득 찼어요. 조금 뒤에 다시 해 주세요.';
    case 'number': return `학번을 다시 확인해 주세요. ${numberHint(refusal.rules)}예요.`;
    // 막힌 까닭은 남의 학번을 넣어 본 사람에게 보이지 않게 하나로 답한다.
    case 'blocked':
    case 'missed': return '이 학번은 지금 줄을 설 수 없어요. 부스에 말해 주세요.';
    case 'limit': return '할 수 있는 횟수를 모두 썼어요.';
    case 'rest': return `게임을 한 뒤에는 조금 쉬어야 해요. ${Math.ceil(refusal.waitMs / 60_000)}분 뒤에 줄을 서 주세요.`;
  }
}

export async function POST(request: Request) {
  const body = await readBody(request);
  const person = readPerson(body);
  if (!person) return fail('학번은 숫자 3~10자리, 이름은 두 글자 이상으로 적어 주세요.', 400);
  if ((body as { agreed?: unknown }).agreed !== true) return fail('개인정보 안내에 동의해야 줄을 설 수 있어요.', 400);
  try {
    const { refusal, view } = await joinLine(person);
    return refusal ? fail(explain(refusal), 409, { problem: refusal.problem, view }) : NextResponse.json({ view });
  } catch (error) {
    console.error('join failed', error);
    return fail('줄을 서지 못했어요. 다시 눌러 주세요.', 502);
  }
}
