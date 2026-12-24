import type { ServiceAccount } from 'firebase-admin/app';

function readAccount(text = ''): ServiceAccount | null {
  try {
    const account = JSON.parse(text);
    return account.private_key && account.client_email ? account : null;
  } catch {
    return null;
  }
}

export function firebaseEnv() {
  const account = readAccount(process.env.FIREBASE_SERVICE_ACCOUNT);
  // Firebase 화면의 설정 코드를 통째로 붙여 넣어도 키만 골라 쓴다.
  const apiKey = process.env.FIREBASE_API_KEY?.match(/AIza[\w-]{35}/)?.[0];
  return account && apiKey ? { account, apiKey } : null;
}

// 개발 중에 Firebase를 아직 연결하지 않았을 때만 로그인 없이 화면을 볼 수 있다.
// 배포본(NODE_ENV=production)에서는 항상 false라서 로그인을 건너뛸 수 없다.
export function isUnlinkedPreview() {
  return process.env.NODE_ENV === 'development' && !firebaseEnv();
}
