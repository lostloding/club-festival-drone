'use client';

import { useCallback, useState } from 'react';
import { useLive } from '@/components/live/use-live';
import type { Queue, QueueAction } from '@/lib/queue/queue';

export type QueueView = Queue & { now: number };

export function useQueue(initial: QueueView) {
  const { view: queue, link, accept } = useLive('/api/admin/queue', initial);
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);

  const act = useCallback(
    async (action: QueueAction) => {
      setBusy(true);
      setMessage('');
      try {
        const response = await fetch('/api/admin/queue', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(action),
          signal: AbortSignal.timeout(10_000),
        });
        const body = await response.json();
        if (body.view) accept(body.view);
        if (!response.ok) setMessage(body.message);
      } catch {
        setMessage('반영됐는지 알 수 없어요. 다시 연결되면 지금 순서를 확인해 주세요.');
      }
      setBusy(false);
    },
    [accept],
  );

  return { queue, act, link, message, busy };
}
