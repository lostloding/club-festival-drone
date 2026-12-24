import { liveStream } from '@/lib/live/stream';
import { isActive } from '@/lib/queue/player';
import { currentPlayer, freshView } from '@/lib/queue/session';

export const maxDuration = 300;

export async function GET(request: Request) {
  const session = await currentPlayer().catch(() => null);
  if (!session) return new Response(null, { status: 401 });
  let seen = '';
  let ended = false;
  let turn = Promise.resolve();
  return liveStream(request, ({ game, queue }, send) => {
    const mine = queue.turn?.id === session.id && queue.turn.status !== 'called';
    // 점수와 줄은 따로 도착한다. 짝이 맞지 않는 짧은 사이에 남의 점수가 보이지 않게 기다린다.
    if (ended || (mine && game.player?.id !== session.id)) return;
    // 점수는 게임하는 본인에게만 보낸다. 기다리는 폰까지 점수마다 깨우지 않는다.
    const revision = `${queue.revision}/${mine ? game.revision : ''}`;
    if (revision === seen) return;
    seen = revision;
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
