'use client';

import type { ReactNode } from 'react';
import { useServerTime } from '@/components/live/use-server-time';
import type { Me } from '@/lib/queue/player';
import { column, screen } from './layout';
import { ScoreBoard } from './score-board';

// 착지판과 같은 팔각형의 테두리가 남은 시간만큼 남는다.
const octagon = 'M100 6H138.9L194 61.1V138.9L138.9 194H61.1L6 138.9V61.1L61.1 6Z';

function TimeLeft({ left, whole }: { left: number; whole: number }) {
  const seconds = Math.ceil(left / 1000);
  const gone = 1 - Math.min(1, left / whole);
  return (
    <div className="relative w-full max-w-72">
      <svg viewBox="0 0 200 200" className="w-full" aria-hidden="true">
        <path d={octagon} fill="none" stroke="#143c98" strokeWidth="12" />
        <path d={octagon} fill="none" stroke="#ffc931" strokeWidth="12" pathLength={1} strokeDasharray="1" strokeDashoffset={-gone} />
      </svg>
      <p role="timer" className="absolute inset-0 flex items-center justify-center font-extrabold">
        <span className={`text-[7.5rem] leading-none tracking-tight tabular-nums ${seconds <= 10 ? 'text-mark' : ''}`}>{seconds}</span>
        <span className="mt-12 text-2xl">초</span>
      </p>
    </div>
  );
}

export function Playing({ me, now, notice }: { me: Me; now: number; notice: ReactNode }) {
  const time = useServerTime(now, 100);
  const goAt = me.goAt ?? 0;
  const left = me.status === 'scoring' ? 0 : Math.max(0, me.deadline! - time);

  if (time < goAt && me.status === 'playing') {
    return (
      <main className={`${screen} bg-mark text-ink`}>
        <div className={column}>
          <p className="text-lg font-semibold">{me.name}님</p>
          <h1 className="mt-1 text-6xl font-extrabold">준비하세요</h1>
          {notice}
          <p role="timer" className="flex flex-1 items-center justify-center text-[18rem] leading-none font-extrabold tabular-nums">{Math.ceil((goAt - time) / 1000)}</p>
        </div>
      </main>
    );
  }
  return (
    <main className={`${screen} bg-pad text-white`}>
      <div className={column}>
        <p className="text-lg">{me.name}님</p>
        <h1 className="mt-1 text-5xl font-extrabold">{left ? '게임 중이에요' : '시간이 끝났어요'}</h1>
        {!left && <p className="mt-3 text-lg">심판이 점수를 확정하면 결과가 여기에 나와요.</p>}
        {notice}
        {left > 0 && (
          <div className="flex flex-1 items-center justify-center py-5">
            <TimeLeft left={left} whole={me.deadline! - goAt} />
          </div>
        )}
        <section aria-label="지금 점수" className={left ? '' : 'my-auto'}>
          <ScoreBoard landing={me.live?.landing ?? null} obstacle={me.live?.obstacle ?? 0} big={!left} />
        </section>
      </div>
    </main>
  );
}
