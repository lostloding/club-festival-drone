'use client';

import { useCallback, useState } from 'react';
import { useLive } from '@/components/live/use-live';
import type { Game, GameAction } from '@/lib/game/game';

type WithoutNumber<T> = T extends unknown ? Omit<T, 'number'> : never;

export type Sent = 'saved' | 'refused' | 'lost';

export function useGameLink(initial: Game) {
  const { view: game, current, link, accept } = useLive('/api/admin/game', initial);
  const [message, setMessage] = useState('');
  const [sending, setSending] = useState(0);

  const act = useCallback(
    async (action: WithoutNumber<GameAction>, { quiet = false } = {}): Promise<Sent> => {
      setSending((count) => count + (quiet ? 0 : 1));
      if (!quiet) setMessage('');
      try {
        const response = await fetch('/api/admin/game', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ ...action, number: current.current.number }),
          signal: AbortSignal.timeout(10_000),
        });
        const body = await response.json();
        if (body.view) accept(body.view);
        if (!response.ok && !quiet) setMessage(body.message);
        return response.ok ? 'saved' : response.status < 500 ? 'refused' : 'lost';
      } catch {
        if (!quiet) setMessage('방금 누른 점수가 들어갔는지 알 수 없어요. 다시 연결되면 화면의 점수를 확인하고 눌러 주세요.');
        return 'lost';
      } finally {
        setSending((count) => count - (quiet ? 0 : 1));
      }
    },
    [accept, current],
  );

  return { game, act, link, message, sending: sending > 0 };
}
