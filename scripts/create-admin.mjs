import { cert, initializeApp } from 'firebase-admin/app';
import { getAuth } from 'firebase-admin/auth';
import { adminEmail } from '../lib/admin-email.ts';

const account = process.env.FIREBASE_SERVICE_ACCOUNT;
const name = process.env.ADMIN_NAME?.trim();
const password = process.env.ADMIN_PASSWORD;

if (!account || !name || !password) {
  console.error('FIREBASE_SERVICE_ACCOUNT, ADMIN_NAME, ADMIN_PASSWORD가 모두 필요해요.');
  process.exit(1);
}
if (!account.trim().startsWith('{')) {
  console.error('FIREBASE_SERVICE_ACCOUNT에는 서비스 계정 키 파일(JSON)의 내용 전체가 들어가야 해요.');
  process.exit(1);
}
if (password.length < 10) {
  console.error('비밀번호는 10자 이상으로 정해 주세요.');
  process.exit(1);
}

const auth = getAuth(initializeApp({ credential: cert(JSON.parse(account)) }));
const email = adminEmail(name);

const existing = await auth.getUserByEmail(email).catch((error) => {
  if (error.code === 'auth/user-not-found') return null;
  throw error;
});
const user = existing ? await auth.updateUser(existing.uid, { password }) : await auth.createUser({ email, password });
await auth.setCustomUserClaims(user.uid, { role: 'admin', adminName: name });
console.log(existing ? '관리자 비밀번호를 바꿨어요.' : '관리자 계정을 만들었어요.');
