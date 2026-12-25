import { getAdmin } from '@/lib/auth';
import { watchEverything, type FullState } from '@/lib/live/store';
import { liveStream } from '@/lib/live/stream';

export const maxDuration = 300;

export async function GET(request: Request) {
  if (!(await getAdmin())) return new Response(null, { status: 401 });
  let last = -1;
  return liveStream<FullState>(request, ({ people }, send) => {
    if (people.revision !== last) send(people);
    last = people.revision;
  }, watchEverything);
}
