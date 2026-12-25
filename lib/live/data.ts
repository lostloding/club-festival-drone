import 'server-only';
import { getFirestore, type Firestore } from 'firebase-admin/firestore';
import { adminApp } from '../firebase/app';

export function database(): Firestore | null {
  const app = adminApp();
  return app && getFirestore(app);
}

// 공개된 사이트만 진짜 자리를 쓴다. 미리보기에서 시험한 줄과 점수는 따로 쌓인다.
export function places(db: Firestore) {
  const root = process.env.VERCEL_ENV === 'production' ? db : db.doc('preview/app');
  return {
    game: root.collection('live').doc('game'),
    queue: root.collection('live').doc('queue'),
    people: root.collection('live').doc('people'),
    results: root.collection('results'),
    players: root.collection('players'),
    recovery: root.collection('recovery'),
  };
}
