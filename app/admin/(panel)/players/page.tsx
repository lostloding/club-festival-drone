import type { Metadata } from 'next';
import { PeopleDesk } from '@/components/people/people-desk';
import { requireAdmin } from '@/lib/auth';
import { readPeople } from '@/lib/live/store';

export const metadata: Metadata = { title: '참가자' };

export default async function PlayersPage() {
  await requireAdmin();
  return <PeopleDesk initial={await readPeople()} />;
}
