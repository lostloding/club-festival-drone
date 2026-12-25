import type { Metadata } from 'next';
import { SettingsDesk } from '@/components/settings/settings-desk';
import { requireAdmin } from '@/lib/auth';

export const metadata: Metadata = { title: '설정' };

export default async function SettingsPage() {
  await requireAdmin();
  return <SettingsDesk />;
}
