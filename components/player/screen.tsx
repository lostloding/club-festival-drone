'use client';

import { useEffect, type ReactNode } from 'react';
import { Backdrop, scenes, type SceneName } from '@/components/scene/backdrop';

type Props = { scene: SceneName; wide?: boolean; children: ReactNode };

// 다음에 나올 그림을 미리 받아 두어 상태가 바뀔 때 빈 화면이 보이지 않게 한다.
const following: Partial<Record<SceneName, SceneName>> = { day: 'sunset', sunset: 'night', night: 'fire' };

export function Screen({ scene, wide = false, children }: Props) {
  const { sky, ground, dark } = scenes[scene];
  useEffect(() => {
    document.documentElement.style.backgroundColor = sky;
    document.querySelector('meta[name=theme-color]')?.setAttribute('content', sky);
    const next = following[scene];
    const timer = next && setTimeout(() => {
      new Image().src = matchMedia('(min-width: 64rem)').matches ? scenes[next].wide : scenes[next].phone;
    }, 1500);
    return () => {
      clearTimeout(timer);
      document.documentElement.style.backgroundColor = '';
    };
  }, [scene, sky]);

  return (
    <main
      style={{ backgroundColor: ground }}
      className={`relative isolate flex min-h-dvh flex-col overflow-x-clip px-5 pt-[max(1.75rem,env(safe-area-inset-top))] pb-[max(1.25rem,env(safe-area-inset-bottom))] ${dark ? 'on-dark text-white' : 'text-ink'}`}
    >
      <Backdrop key={scene} scene={scene} />
      <div className={`mx-auto flex w-full flex-1 flex-col ${wide ? 'max-w-6xl' : 'max-w-md'}`}>{children}</div>
    </main>
  );
}
