'use client';

import { useCallback, useState } from 'react';
import { useLive } from '@/components/live/use-live';
import type { PeopleAction } from '@/lib/people/actions';
import type { People } from '@/lib/people/people';

export type Act = (action: PeopleAction) => Promise<{ ok: boolean; message?: string; code?: string }>;

export function usePeople(initial: People) {
  const { view: people, link, accept } = useLive('/api/admin/players', initial);
  const [busy, setBusy] = useState(false);

  const act: Act = useCallback(
    async (action) => {
      setBusy(true);
      try {
        const response = await fetch('/api/admin/players', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(action),
          signal: AbortSignal.timeout(15_000),
        });
        const body = await response.json();
        if (body.view) accept(body.view);
        return { ok: response.ok, message: body.message, code: body.code };
      } catch {
        return { ok: false, message: '저장됐는지 알 수 없어요. 다시 연결되면 기록을 확인해 주세요.' };
      } finally {
        setBusy(false);
      }
    },
    [accept],
  );

  return { people, act, link, busy };
}
