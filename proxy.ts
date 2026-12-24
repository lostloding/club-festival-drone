import { NextResponse, type NextRequest } from 'next/server';
import { isUnlinkedPreview } from './lib/firebase/env';
import { readSession, SESSION_COOKIE } from './lib/firebase/session';

export async function proxy(request: NextRequest) {
  if (isUnlinkedPreview() || request.nextUrl.pathname === '/admin/login') return NextResponse.next();
  const session = await readSession(request.cookies.get(SESSION_COOKIE)?.value, false);
  return session ? NextResponse.next() : NextResponse.redirect(new URL('/admin/login', request.url));
}

export const config = { matcher: '/admin/:path*' };
