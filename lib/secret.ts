import 'server-only';
import { createHash, randomUUID } from 'node:crypto';

const root = process.env.FIREBASE_SERVICE_ACCOUNT || randomUUID();

// 서버만 아는 값에서 쓰임새마다 다른 비밀을 만든다. 따로 넣어야 하는 환경 변수를 늘리지 않으려는 것이다.
export const derivedKey = (purpose: string) => createHash('sha256').update(`${purpose}:${root}`).digest();
