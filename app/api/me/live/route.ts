import { liveStream } from '@/lib/live/stream';
import { isActive } from '@/lib/queue/player';
import { currentPlayer, freshView } from '@/lib/queue/session';

export const maxDuration = 300;

export async function GET(request: Request) {
  const session = await currentPlayer().catch(() => null);
  if (!session) return new Response(null, { status: 401 });
  let seen = -1;
  let ended = false;
  let turn = Promise.resolve();
  return liveStream(request, ({ game, queue }, send) => {
    if (queue.revision === seen || ended) return;
    seen = queue.revision;
    // 기록을 읽는 동안 다음 소식이 와도 순서대로 보낸다.
    turn = turn
      .then(async () => {
        if (ended) return;
        const view = await freshView({ game, queue }, session);
        // 끝난 사람의 화면은 더 바뀌지 않으므로 줄이 움직일 때마다 기록을 다시 읽지 않는다.
        ended = !view.me || !isActive(view.me.status);
        send(view);
      })
      .catch((error) => console.error('player view failed', error));
  });
}
