import type { Metadata } from 'next';
import { QueueDesk } from '@/components/queue/queue-desk';
import { requireAdmin } from '@/lib/auth';
import { readState } from '@/lib/live/store';

export const metadata: Metadata = { title: '대기열' };

export default async function QueuePage() {
  await requireAdmin();
  const { queue } = await readState();
  return <QueueDesk initial={{ ...queue, now: Date.now() }} />;
}
