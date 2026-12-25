import type { Metadata } from 'next';
import { JoinNote } from '@/components/board/join-note';
import { RankingBoard } from '@/components/board/ranking-board';
import { currentBoard } from '@/lib/people/current-board';

export const metadata: Metadata = { title: '순위표', robots: { index: false } };

export default async function RankingPage() {
  return <RankingBoard initial={await currentBoard()}><JoinNote /></RankingBoard>;
}
