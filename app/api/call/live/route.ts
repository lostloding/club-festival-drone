import { liveStream } from '@/lib/live/stream';
import { callView } from '@/lib/queue/call-view';

export const maxDuration = 300;

export async function GET(request: Request) {
  let last = -1;
  return liveStream(request, ({ queue }, send) => {
    if (queue.revision !== last) send(callView(queue, Date.now()));
    last = queue.revision;
  });
}
