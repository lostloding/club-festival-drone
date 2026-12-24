import { getAdmin } from '@/lib/auth';
import { liveStream } from '@/lib/live/stream';

export const maxDuration = 300;

export async function GET(request: Request) {
  if (!(await getAdmin())) return new Response(null, { status: 401 });
  let last = -1;
  return liveStream(request, ({ game }, send) => {
    if (game.revision !== last) send(game);
    last = game.revision;
  });
}
