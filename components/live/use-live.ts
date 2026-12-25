'use client';

import { useCallback, useEffect, useRef, useState } from 'react';

const CHECK_MS = 3000;
const SILENT_MS = 13_000;

export type Link = 'on' | 'off' | 'loggedOut';

// url은 지금 상태를 { view }로 답하고, url/live는 바뀔 때마다 보내 준다.
export function useLive<View extends { revision: number }>(url: string, initial: View, wants: (view: View) => boolean = () => true) {
  const [view, setView] = useState(initial);
  const enabled = wants(view);
  const [link, setLink] = useState<Link>('on');
  const current = useRef(initial);

  // 늦게 도착한 예전 내용이 새 내용을 덮지 않게 한다.
  const accept = useCallback((next: View) => {
    if (next.revision < current.current.revision) return;
    current.current = next;
    setView(next);
  }, []);

  useEffect(() => {
    if (!enabled) return;
    let source: EventSource;
    let heardAt = Date.now();
    let checking = false;
    const heard = () => {
      heardAt = Date.now();
      setLink('on');
    };
    const listen = () => {
      source?.close();
      source = new EventSource(`${url}/live`);
      source.onmessage = ({ data }) => {
        heard();
        accept(JSON.parse(data));
      };
      source.addEventListener('ping', heard);
      source.onerror = () => {
        if (source.readyState !== EventSource.CLOSED) void check();
      };
    };
    const check = async () => {
      if (checking) return;
      checking = true;
      const response = await fetch(url, { signal: AbortSignal.timeout(5000) }).catch(() => null);
      const body = response?.ok ? await response.json().catch(() => null) : null;
      checking = false;
      setLink(body ? 'on' : response?.status === 401 ? 'loggedOut' : 'off');
      if (!body) return;
      accept(body.view);
      // 서버가 오류로 답하면 브라우저는 실시간 연결을 다시 시도하지 않는다.
      if (source.readyState === EventSource.CLOSED) listen();
    };

    listen();
    // 실시간 연결을 막는 와이파이에서는 직접 물어봐서 맞춘다.
    const timer = setInterval(() => {
      if (!document.hidden && Date.now() - heardAt > SILENT_MS) void check();
    }, CHECK_MS);
    const cut = () => setLink('off');
    const back = () => {
      if (document.hidden) return;
      listen();
      void check();
    };
    window.addEventListener('offline', cut);
    // 뒤로 가기로 돌아온 화면은 실시간 연결이 끊긴 채로 다시 나타난다.
    const restored = ({ persisted }: PageTransitionEvent) => persisted && back();
    window.addEventListener('online', back);
    window.addEventListener('pageshow', restored);
    document.addEventListener('visibilitychange', back);

    return () => {
      source.close();
      clearInterval(timer);
      window.removeEventListener('offline', cut);
      window.removeEventListener('online', back);
      window.removeEventListener('pageshow', restored);
      document.removeEventListener('visibilitychange', back);
    };
  }, [accept, enabled, url]);

  return { view, current, link, accept };
}
