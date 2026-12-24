'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import type { Game, GameAction } from '@/lib/game/game';

const CHECK_MS = 3000;
const SILENT_MS = 13_000;

type WithoutNumber<T> = T extends unknown ? Omit<T, 'number'> : never;

export function useGame(initial: Game) {
  const [game, setGame] = useState(initial);
  const [link, setLink] = useState<'on' | 'off' | 'loggedOut'>('on');
  const [message, setMessage] = useState('');
  const [sending, setSending] = useState(0);
  const current = useRef(initial);

  // 늦게 도착한 예전 점수가 새 점수를 덮지 않게 한다.
  const accept = useCallback((next: Game) => {
    if (next.revision < current.current.revision) return;
    current.current = next;
    setGame(next);
  }, []);

  useEffect(() => {
    let source: EventSource;
    let heardAt = Date.now();
    let checking = false;
    const heard = () => {
      heardAt = Date.now();
      setLink('on');
    };
    const listen = () => {
      source?.close();
      source = new EventSource('/api/admin/game/live');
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
      const response = await fetch('/api/admin/game', { signal: AbortSignal.timeout(5000) }).catch(() => null);
      const body = response?.ok ? await response.json().catch(() => null) : null;
      checking = false;
      setLink(body ? 'on' : response?.status === 401 ? 'loggedOut' : 'off');
      if (!body) return;
      accept(body.game);
      // 서버가 오류로 답하면 브라우저는 실시간 연결을 다시 시도하지 않는다.
      if (source.readyState === EventSource.CLOSED) listen();
    };

    listen();
    // 실시간 연결을 막는 와이파이에서는 직접 물어봐서 점수를 맞춘다.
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
    window.addEventListener('online', back);
    document.addEventListener('visibilitychange', back);

    return () => {
      source.close();
      clearInterval(timer);
      window.removeEventListener('offline', cut);
      window.removeEventListener('online', back);
      document.removeEventListener('visibilitychange', back);
    };
  }, [accept]);

  const act = useCallback(
    async (action: WithoutNumber<GameAction>) => {
      setSending((count) => count + 1);
      setMessage('');
      try {
        const response = await fetch('/api/admin/game', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ ...action, number: current.current.number }),
          signal: AbortSignal.timeout(10_000),
        });
        const body = await response.json();
        if (body.game) accept(body.game);
        if (!response.ok) setMessage(body.message);
        return response.ok;
      } catch {
        setMessage('방금 누른 점수가 들어갔는지 알 수 없어요. 다시 연결되면 화면의 점수를 확인하고 눌러 주세요.');
        return false;
      } finally {
        setSending((count) => count - 1);
      }
    },
    [accept],
  );

  return { game, act, link, message, sending: sending > 0 };
}
