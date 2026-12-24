import { getAdmin } from '@/lib/auth';
import { watchGame } from '@/lib/game/store';

export const maxDuration = 300;

const PING_MS = 10_000;
// 서버가 강제로 끊기 전에 먼저 닫으면 브라우저가 알아서 다시 잇고, 그때 로그인도 다시 확인한다.
const CLOSE_MS = 280_000;

export async function GET(request: Request) {
  if (!(await getAdmin())) return new Response(null, { status: 401 });

  const encoder = new TextEncoder();
  let close = () => {};
  const stream = new ReadableStream<Uint8Array>({
    start(controller) {
      const timers: NodeJS.Timeout[] = [];
      let unwatch = () => {};
      let closed = false;
      const send = (text: string) => !closed && controller.enqueue(encoder.encode(text));
      close = () => {
        if (closed) return;
        closed = true;
        timers.forEach(clearTimeout);
        unwatch();
        try {
          controller.close();
        } catch {
          // 브라우저가 먼저 끊은 경우
        }
      };
      timers.push(setInterval(() => send('event: ping\ndata: 1\n\n'), PING_MS), setTimeout(() => close(), CLOSE_MS));
      request.signal.addEventListener('abort', close);
      unwatch = watchGame((game) => send(`data: ${JSON.stringify(game)}\n\n`), close);
      if (request.signal.aborted) close();
    },
    cancel: () => close(),
  });

  return new Response(stream, {
    headers: { 'Content-Type': 'text/event-stream', 'Cache-Control': 'no-cache, no-transform', 'X-Accel-Buffering': 'no' },
  });
}
