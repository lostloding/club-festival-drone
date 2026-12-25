import type { Metadata } from 'next';
import { RankingDesk } from '@/components/people/ranking-desk';
import { requireAdmin } from '@/lib/auth';
import { readPeople } from '@/lib/live/store';

export const metadata: Metadata = { title: '순위' };

export default async function RankingPage() {
  await requireAdmin();
  return <RankingDesk initial={await readPeople()} />;
}
