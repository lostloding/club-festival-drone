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
    status === 'live' && !muted ? ['카메라 켜짐', 'bg-[#74d1a4]']
    : status === 'starting' ? ['카메라 켜는 중', 'bg-mark']
    : status === 'idle' ? ['카메라 꺼짐', 'bg-white/60']
    : ['카메라 확인 필요', 'bg-[#ff9473]'];
  return (
    <Link href="/admin/camera" className="flex items-center gap-2 rounded-lg bg-ink/80 px-3 py-1.5 font-semibold whitespace-nowrap" aria-live="polite">
      <span className={`octagon size-3 ${color}`} aria-hidden="true" />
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
    <header className="on-dark bg-[linear-gradient(rgb(20_66_150/0.5),rgb(20_66_150/0.5)),url(/art/sky.webp)] bg-cover bg-center text-white">
      <div className="mx-auto flex max-w-7xl flex-wrap items-center gap-x-1.5 gap-y-2 px-4 py-3 sm:gap-x-3 sm:px-8">
        <p className="mr-auto flex items-center gap-1.5 font-display text-2xl leading-none whitespace-nowrap sm:gap-2 sm:text-3xl xl:mr-6">
          <img src="/art/drone.webp" alt="" className="-my-2 w-10 sm:w-12" />
          드론 착지
        </p>
        <nav aria-label="관리자 메뉴" className="order-last -mx-4 flex w-[calc(100%+2rem)] gap-1 overflow-x-auto px-4 [scrollbar-width:none] sm:mx-0 sm:w-full sm:px-0 xl:order-none xl:mr-auto xl:w-auto">
          {tabs.map(([href, label]) => {
            const active = path === href;
            return (
              <Link
                key={href}
                href={href}
                aria-current={active ? 'page' : undefined}
                className={`shrink-0 rounded-lg px-3.5 py-1.5 font-semibold -outline-offset-3 ${active ? 'bg-white text-ink' : 'hover:bg-ink/60'}`}
              >
                {label}
              </Link>
            );
          })}
        </nav>
        <CameraChip />
        {!admin.preview && (
          <button onClick={logout} className="rounded-lg px-1.5 py-1.5 font-semibold whitespace-nowrap sm:px-2 hover:bg-ink/60">로그아웃</button>
        )}
      </div>
    </header>
  );
}
