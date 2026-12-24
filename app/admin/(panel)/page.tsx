import type { Metadata } from 'next';
import { ScoreDesk } from '@/components/game/score-desk';
import { requireAdmin } from '@/lib/auth';
import { readGame } from '@/lib/game/store';

export const metadata: Metadata = { title: '대시보드' };

export default async function DashboardPage() {
  await requireAdmin();
  return <ScoreDesk initial={await readGame()} />;
}
