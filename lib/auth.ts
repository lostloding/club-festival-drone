import 'server-only';
import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import { cache } from 'react';
import { isUnlinkedPreview } from './firebase/env';
import { readSession, SESSION_COOKIE } from './firebase/session';

export type Admin = { name: string; preview: boolean };

export const getAdmin = cache(async (): Promise<Admin | null> => {
  if (isUnlinkedPreview()) return { name: '로그인 연결 전', preview: true };
  const session = await readSession((await cookies()).get(SESSION_COOKIE)?.value, true);
  return session && { name: session.name, preview: false };
});

export async function requireAdmin() {
  const admin = await getAdmin();
  if (!admin) redirect('/admin/login');
  return admin;
}
