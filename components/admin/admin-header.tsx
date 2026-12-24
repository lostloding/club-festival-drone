'use client';

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useCamera } from '@/components/camera/camera-provider';
import type { Admin } from '@/lib/auth';

const tabs = [
  ['/admin', '대시보드'],
  ['/admin/queue', '대기열'],
  ['/admin/players', '참가자'],
  ['/admin/ranking', '순위'],
  ['/admin/camera', '카메라 인식'],
  ['/admin/settings', '설정'],
];

function CameraChip() {
  const { status, muted } = useCamera();
  const [text, color] =
    status === 'live' && !muted ? ['카메라 켜짐', 'bg-[#4be3a4]']
    : status === 'starting' ? ['카메라 켜는 중', 'bg-mark']
    : status === 'idle' ? ['카메라 꺼짐', 'bg-[#9db3d6]']
    : ['카메라 확인 필요', 'bg-[#ff9384]'];
  return (
    <Link href="/admin/camera" className="flex items-center gap-2 rounded-lg bg-pad-deep px-3 py-1.5 font-semibold" aria-live="polite">
      <span className={`size-3 rounded-full ${color}`} aria-hidden="true" />
      {text}
    </Link>
  );
}

export function AdminHeader({ admin }: { admin: Admin }) {
  const path = usePathname();
  const router = useRouter();

  async function logout() {
    await fetch('/api/admin/logout', { method: 'POST' }).catch(() => null);
    router.replace('/admin/login');
    router.refresh();
  }

  return (
    <header className="bg-pad text-white [&_:focus-visible]:outline-mark">
      <div className="mx-auto flex max-w-7xl flex-wrap items-center gap-x-4 gap-y-2 px-5 pt-4 sm:px-8">
        <p className="mr-auto text-xl font-extrabold">드론 착지 게임 운영</p>
        <CameraChip />
        <span>{admin.name}</span>
        {!admin.preview && (
          <button onClick={logout} className="rounded-lg border border-white px-3 py-1 hover:bg-white hover:text-pad">로그아웃</button>
        )}
      </div>
      <nav aria-label="관리자 메뉴" className="mx-auto mt-3 flex max-w-7xl gap-1 overflow-x-auto px-3 sm:px-6">
        {tabs.map(([href, label]) => {
          const active = path === href;
          return (
            <Link
              key={href}
              href={href}
              aria-current={active ? 'page' : undefined}
              className={`shrink-0 rounded-t-xl px-4 py-2.5 font-semibold -outline-offset-4 ${active ? 'bg-sky text-ink' : 'hover:bg-pad-deep'}`}
            >
              {label}
            </Link>
          );
        })}
      </nav>
    </header>
  );
}
