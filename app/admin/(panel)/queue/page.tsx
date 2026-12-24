import type { Metadata } from 'next';
import { QueueDesk } from '@/components/queue/queue-desk';
import { requireAdmin } from '@/lib/auth';

export const metadata: Metadata = { title: '대기열' };

export default async function QueuePage() {
  await requireAdmin();
  return <QueueDesk />;
}
