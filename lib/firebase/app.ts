import { cert, getApps, initializeApp } from 'firebase-admin/app';
import { firebaseEnv } from './env';

export function adminApp() {
  const env = firebaseEnv();
  if (!env) return null;
  return getApps()[0] ?? initializeApp({ credential: cert(env.account) });
}
