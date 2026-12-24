import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import { AdminLiveProvider } from '@/components/admin/admin-live';
import { AdminHeader } from '@/components/admin/admin-header';
import { CameraProvider } from '@/components/camera/camera-provider';
import { AutoScore } from '@/components/game/auto-score';
import { requireAdmin } from '@/lib/auth';
import { readState } from '@/lib/live/store';

export const metadata: Metadata = { title: '관리자', robots: { index: false } };

export default async function PanelLayout({ children }: { children: ReactNode }) {
  const admin = await requireAdmin();
  const { game, queue } = await readState();
  return (
    <CameraProvider>
      <AdminLiveProvider game={game} queue={{ ...queue, now: Date.now() }}>
        <AutoScore />
        <AdminHeader admin={admin} />
        {admin.preview && (
          <p className="bg-mark px-5 py-2 text-center">
            로그인과 저장을 연결하기 전이라 미리보기에서만 바로 열려요. 여기서 매긴 점수는 시험용이라 나중에 사라져요.
          </p>
        )}
        <main className="mx-auto max-w-7xl px-4 pt-3 pb-10 sm:px-8">{children}</main>
      </AdminLiveProvider>
    </CameraProvider>
  );
}
