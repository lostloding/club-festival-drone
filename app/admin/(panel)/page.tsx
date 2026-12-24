import type { Metadata } from 'next';
import { ScoreDesk } from '@/components/game/score-desk';
import { JoinQr } from '@/components/queue/join-qr';
import { TurnStrip } from '@/components/queue/turn-strip';
import { requireAdmin } from '@/lib/auth';

export const metadata: Metadata = { title: '대시보드' };

export default async function DashboardPage() {
  await requireAdmin();
  return (
    <>
      <TurnStrip />
      <ScoreDesk>
        <JoinQr />
      </ScoreDesk>
    </>
  );
}
