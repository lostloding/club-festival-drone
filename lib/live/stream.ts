import 'server-only';
import { watchState, type State } from './store';

const PING_MS = 10_000;
// 서버가 강제로 끊기 전에 먼저 닫으면 브라우저가 알아서 다시 잇고, 그때 본인 확인도 다시 한다.
const CLOSE_MS = 280_000;

type Send = (value: unknown) => void;

type Watch<T> = (onState: (state: T) => void, onError: () => void) => () => void;

export function liveStream(request: Request, onState: (state: State, send: Send) => void): Response;
export function liveStream<T>(request: Request, onState: (state: T, send: Send) => void, watch: Watch<T>): Response;
export function liveStream(request: Request, onState: (state: State, send: Send) => void, watch: Watch<State> = watchState) {
  const encoder = new TextEncoder();
  let close = () => {};
  const stream = new ReadableStream<Uint8Array>({
    start(controller) {
      const timers: NodeJS.Timeout[] = [];
      let unwatch = () => {};
      let closed = false;
      const write = (text: string) => !closed && controller.enqueue(encoder.encode(text));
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
      timers.push(setInterval(() => write('event: ping\ndata: 1\n\n'), PING_MS), setTimeout(() => close(), CLOSE_MS));
      request.signal.addEventListener('abort', close);
      unwatch = watch((state) => onState(state, (value) => write(`data: ${JSON.stringify(value)}\n\n`)), close);
      if (closed) unwatch();
      if (request.signal.aborted) close();
    },
    cancel: () => close(),
  });

  return new Response(stream, {
    headers: { 'Content-Type': 'text/event-stream', 'Cache-Control': 'no-cache, no-transform', 'X-Accel-Buffering': 'no' },
  });
}
