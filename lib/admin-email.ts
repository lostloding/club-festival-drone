import { createHash } from 'node:crypto';

// Firebase 로그인은 이메일이 필요해서, 관리자 이름을 내부용 주소로 바꿔 쓴다.
export function adminEmail(name: string) {
  const clean = name.normalize('NFC').trim().replace(/\s+/g, ' ').toLowerCase();
  const id = createHash('sha256').update(clean).digest('hex').slice(0, 32);
  return `admin-${id}@club-festival-drone.example.com`;
}
