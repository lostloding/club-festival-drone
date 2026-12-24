import 'server-only';
import { getFirestore, type Firestore } from 'firebase-admin/firestore';
import { adminApp } from '../firebase/app';
import { newGame, play, type Game, type GameAction } from './game';

type Watcher = (game: Game) => void;
type Memory = { game: Game; watchers: Set<Watcher> };

// Firebase를 연결하기 전 미리보기에서만 쓰는 임시 자리. 서버를 껐다 켜면 사라진다.
const memory = ((globalThis as { previewGame?: Memory }).previewGame ??= { game: newGame, watchers: new Set() });

const live = (db: Firestore) => db.doc('live/game');

function database() {
  const app = adminApp();
  return app && getFirestore(app);
}

export async function readGame(): Promise<Game> {
  const db = database();
  if (!db) return memory.game;
  return ((await live(db).get()).data() as Game | undefined) ?? newGame;
}

type Outcome = { game: Game; accepted: boolean };
type Turn = { action: GameAction; done: (outcome: Outcome) => void; fail: (error: unknown) => void };

let waiting: Turn[] = [];
let saving = false;

// 한 번 저장하는 동안 들어온 점수는 모아서 다음에 한꺼번에 저장한다. 하나씩 저장하면 서로 기다리느라 몇 초씩 밀린다.
async function saveWaiting(db: Firestore) {
  if (saving) return;
  saving = true;
  while (waiting.length) {
    const turns = waiting;
    waiting = [];
    try {
      const outcomes = await db.runTransaction(async (transaction) => {
        const at = Date.now();
        let game = ((await transaction.get(live(db))).data() as Game | undefined) ?? newGame;
        const outcomes = turns.map(({ action }): Outcome => {
          const next = play(game, action, at);
          if (!next) return { game, accepted: false };
          game = next.game;
          if (next.result) transaction.create(db.collection('results').doc(), { ...next.result, finishedAt: at });
          return { game, accepted: true };
        });
        if (outcomes.some(({ accepted }) => accepted)) transaction.set(live(db), game);
        return outcomes;
      });
      turns.forEach(({ done }, index) => done(outcomes[index]));
    } catch (error) {
      turns.forEach(({ fail }) => fail(error));
    }
  }
  saving = false;
}

export async function playGame(action: GameAction): Promise<Outcome> {
  const db = database();
  if (!db) {
    const next = play(memory.game, action, Date.now());
    if (!next) return { game: memory.game, accepted: false };
    memory.game = next.game;
    memory.watchers.forEach((watcher) => watcher(next.game));
    return { game: next.game, accepted: true };
  }
  return new Promise((done, fail) => {
    waiting.push({ action, done, fail });
    void saveWaiting(db);
  });
}

export function watchGame(onGame: Watcher, onError: () => void): () => void {
  const db = database();
  if (!db) {
    memory.watchers.add(onGame);
    onGame(memory.game);
    return () => void memory.watchers.delete(onGame);
  }
  return live(db).onSnapshot(
    (snapshot) => onGame((snapshot.data() as Game | undefined) ?? newGame),
    (error) => {
      console.error('game watch failed', error);
      onError();
    },
  );
}
