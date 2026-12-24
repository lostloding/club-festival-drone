import { NextResponse } from 'next/server';
import { adminEmail } from '@/lib/admin-email';
import { firebaseEnv } from '@/lib/firebase/env';
import { createSession, SESSION_COOKIE, sessionCookieOptions, signIn } from '@/lib/firebase/session';

const fail = (message: string, status: number) => NextResponse.json({ message }, { status });
const mismatch = ['INVALID_LOGIN_CREDENTIALS', 'EMAIL_NOT_FOUND', 'INVALID_PASSWORD', 'USER_DISABLED'];

export async function POST(request: Request) {
  const body = await request.json().catch(() => null);
  const name = typeof body?.name === 'string' ? body.name.trim() : '';
  const password = typeof body?.password === 'string' ? body.password : '';
  if (!name || !password || name.length > 50 || password.length > 200) {
    return fail('이름과 비밀번호를 모두 입력해 주세요.', 400);
  }
  if (!firebaseEnv()) return fail('아직 로그인 설정이 끝나지 않았어요. 설정을 먼저 마쳐 주세요.', 503);

  try {
    const { idToken, error } = await signIn(adminEmail(name), password);
    if (error === 'TOO_MANY_ATTEMPTS_TRY_LATER') {
      return fail('로그인을 너무 여러 번 시도했어요. 5분 뒤에 다시 해 주세요.', 429);
    }
    if (error && !mismatch.includes(error)) throw new Error(error);

    const session = idToken && (await createSession(idToken));
    if (!session) return fail('이름이나 비밀번호가 맞지 않아요.', 401);
    const response = NextResponse.json({ ok: true });
    response.cookies.set(SESSION_COOKIE, session, sessionCookieOptions);
    return response;
  } catch (error) {
    console.error('admin login failed', error);
    return fail('로그인 서버에 연결하지 못했어요. 잠시 뒤 다시 시도해 주세요.', 502);
  }
}
