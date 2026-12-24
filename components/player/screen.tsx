'use client';

import { useEffect, type ReactNode } from 'react';

type Props = { color: string; dark?: boolean; wide?: boolean; children: ReactNode };

// 화면 전체 색으로 지금 상태를 알린다. 끝까지 당겼을 때나 폰의 위쪽 띠에도 같은 색이 이어진다.
export function Screen({ color, dark = false, wide = false, children }: Props) {
  useEffect(() => {
    document.documentElement.style.backgroundColor = color;
    document.querySelector('meta[name=theme-color]')?.setAttribute('content', color);
    return () => {
      document.documentElement.style.backgroundColor = '';
    };
  }, [color]);

  return (
    <main
      style={{ backgroundColor: color }}
      className={`flex min-h-dvh flex-col overflow-x-clip px-6 pt-[max(2rem,env(safe-area-inset-top))] pb-[max(1.5rem,env(safe-area-inset-bottom))] ${dark ? 'on-dark text-white' : 'text-ink'}`}
    >
      <div className={`mx-auto flex w-full flex-1 flex-col ${wide ? 'max-w-5xl' : 'max-w-md'}`}>{children}</div>
    </main>
  );
}
