import { getAuth } from 'firebase-admin/auth';
import { adminApp } from './app';
import { firebaseEnv } from './env';

const developing = process.env.NODE_ENV === 'development';

export const SESSION_COOKIE = '__session';
const SESSION_MS = 5 * 24 * 60 * 60 * 1000;

// 미리보기는 다른 사이트 안의 작은 창에서 열려서 lax 쿠키가 저장되지 않는다.
export const sessionCookieOptions = {
  httpOnly: true,
  secure: true,
  path: '/',
  maxAge: SESSION_MS / 1000,
  ...(developing ? { sameSite: 'none' as const, partitioned: true } : { sameSite: 'lax' as const }),
};

function adminAuth() {
  const app = adminApp();
  return app && getAuth(app);
}

export async function signIn(email: string, password: string) {
  const emulator = process.env.FIREBASE_AUTH_EMULATOR_HOST;
  const host = emulator ? `http://${emulator}/identitytoolkit.googleapis.com` : 'https://identitytoolkit.googleapis.com';
  const response = await fetch(`${host}/v1/accounts:signInWithPassword?key=${firebaseEnv()!.apiKey}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password, returnSecureToken: true }),
    signal: AbortSignal.timeout(10_000),
  });
  const body = await response.json();
  if (response.ok) return { idToken: String(body.idToken) };
  // 예: "TOO_MANY_ATTEMPTS_TRY_LATER : 설명"
  return { error: String(body.error?.message ?? response.status).split(' ')[0] };
}

export async function createSession(idToken: string) {
  const auth = adminAuth()!;
  const token = await auth.verifyIdToken(idToken);
  if (token.role !== 'admin') return null;
  return auth.createSessionCookie(idToken, { expiresIn: SESSION_MS });
}

const sessionProblems = new Set([
  'auth/argument-error', 'auth/session-cookie-expired', 'auth/session-cookie-revoked', 'auth/invalid-session-cookie',
  'auth/user-disabled', 'auth/user-not-found',
]);

// strict이면 비밀번호가 바뀌었거나 삭제된 계정인지도 Firebase에 물어본다.
export async function readSession(cookie: string | undefined, strict: boolean) {
  if (!cookie) return null;
  try {
    const session = await adminAuth()?.verifySessionCookie(cookie, strict);
    return session?.role === 'admin' ? { name: String(session.adminName ?? '관리자') } : null;
  } catch (error) {
    if (!sessionProblems.has((error as { code?: string }).code ?? '')) console.error('session check failed', error);
    return null;
  }
}
