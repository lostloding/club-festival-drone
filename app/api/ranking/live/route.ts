import { watchEverything, type FullState } from '@/lib/live/store';
import { liveStream } from '@/lib/live/stream';
import { boardView } from '@/lib/people/board';
import { currentPlayer } from '@/lib/queue/session';

export const maxDuration = 300;

export async function GET(request: Request) {
  const me = (await currentPlayer().catch(() => null))?.player ?? null;
  let seen = '';
  return liveStream<FullState>(request, ({ queue, people }, send) => {
    const view = boardView(people, queue.rules, queue.revision, me);
    // 줄이 움직일 때마다 같은 순위를 다시 보내지 않는다.
    const { revision, ...shown } = view;
    const now = JSON.stringify(shown);
    if (now !== seen) send(view);
    seen = now;
  }, watchEverything);
}
