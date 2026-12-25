import { randomInt } from 'node:crypto';
import { NextResponse } from 'next/server';
import { getAdmin } from '@/lib/auth';
import { fail, loggedOut, readBody } from '@/lib/http';
import { change, readPeople } from '@/lib/live/store';
import { managePeople, readPeopleAction } from '@/lib/people/actions';

export const maxDuration = 300;

export async function GET() {
  if (!(await getAdmin())) return loggedOut();
  try {
    return NextResponse.json({ view: await readPeople() });
  } catch (error) {
    console.error('people read failed', error);
    return fail('참가자를 불러오지 못했어요.', 502);
  }
}

export async function POST(request: Request) {
  if (!(await getAdmin())) return loggedOut();
  const body = await readBody(request);
  const action = readPeopleAction(body);
  if (!action) {
    const editing = (body as { type?: unknown } | null)?.type === 'edit';
    return fail(editing ? '학번은 숫자 3~10자리, 이름은 두 글자 이상으로 적어 주세요.' : '알 수 없는 요청이에요.', 400);
  }
  const code = String(randomInt(10_000)).padStart(4, '0');
  try {
    const { value: message, people } = await change((draft) => managePeople(draft, action, code));
    if (message) return fail(message, 409, { view: people });
    return NextResponse.json({ view: people, ...(action.type === 'code' ? { code } : {}) });
  } catch (error) {
    console.error('people action failed', error);
    return fail('저장하지 못했어요. 다시 눌러 주세요.', 502);
  }
}
