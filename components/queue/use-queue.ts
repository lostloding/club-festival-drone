'use client';

import { useCallback, useState } from 'react';
import { useLive } from '@/components/live/use-live';
import type { Queue, QueueAction } from '@/lib/queue/queue';

export type QueueView = Queue & { now: number };

export function useQueueLink(initial: QueueView) {
  const { view: queue, link, accept } = useLive('/api/admin/queue', initial);
  const [message, setMessage] = useState('');
  const [done, setDone] = useState('');
  const [busy, setBusy] = useState(false);

  const act = useCallback(
    async (action: QueueAction) => {
      setBusy(true);
      setMessage('');
      setDone('');
      try {
        const response = await fetch('/api/admin/queue', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(action),
          signal: AbortSignal.timeout(10_000),
        });
        const body = await response.json();
        if (body.view) accept(body.view);
        (response.ok ? setDone : setMessage)(body.message ?? '');
      } catch {
        setMessage('반영됐는지 알 수 없어요. 다시 연결되면 지금 순서를 확인해 주세요.');
      }
      setBusy(false);
    },
    [accept],
  );

  return { queue, act, accept, link, message, done, busy };
}
