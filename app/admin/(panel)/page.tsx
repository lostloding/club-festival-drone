import type { Metadata } from 'next';
import { ScoreDesk } from '@/components/game/score-desk';
import { JoinQr } from '@/components/queue/join-qr';
import { TurnStrip } from '@/components/queue/turn-strip';
import { requireAdmin } from '@/lib/auth';
import { readState } from '@/lib/live/store';

export const metadata: Metadata = { title: '대시보드' };

export default async function DashboardPage() {
  await requireAdmin();
  const { game, queue } = await readState();
  return (
    <>
      <TurnStrip initial={{ ...queue, now: Date.now() }} />
      <ScoreDesk initial={game}>
        <JoinQr />
      </ScoreDesk>
    </>
  );
}
