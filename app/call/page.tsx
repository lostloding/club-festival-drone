import type { Metadata } from 'next';
import { connection } from 'next/server';
import { CallBoard } from '@/components/board/call-board';
import { JoinNote } from '@/components/board/join-note';
import { readState } from '@/lib/live/store';
import { callView } from '@/lib/queue/call-view';

export const metadata: Metadata = { title: '지금 차례', robots: { index: false } };

export default async function CallPage() {
  await connection();
  return <CallBoard initial={callView((await readState()).queue, Date.now())}><JoinNote /></CallBoard>;
}
