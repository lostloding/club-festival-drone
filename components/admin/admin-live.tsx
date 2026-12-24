'use client';

import { createContext, use, type ReactNode } from 'react';
import { useGameLink } from '@/components/game/use-game';
import { useQueueLink, type QueueView } from '@/components/queue/use-queue';
import type { Game } from '@/lib/game/game';

type Live = { game: ReturnType<typeof useGameLink>; queue: ReturnType<typeof useQueueLink> };

const LiveContext = createContext<Live | null>(null);

function useAdminLive() {
  const value = use(LiveContext);
  if (!value) throw new Error('AdminLiveProvider가 필요해요.');
  return value;
}

export const useGame = () => useAdminLive().game;
export const useQueue = () => useAdminLive().queue;

// 어느 탭을 보고 있어도 카메라 점수가 들어가도록 관리자 화면 전체에서 줄과 점수를 한 번만 받는다.
export function AdminLiveProvider({ game, queue, children }: { game: Game; queue: QueueView; children: ReactNode }) {
  const value = { game: useGameLink(game), queue: useQueueLink(queue) };
  return <LiveContext value={value}>{children}</LiveContext>;
}
