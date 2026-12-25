'use client';

import type { ReactNode } from 'react';
import { useServerTime } from '@/components/live/use-server-time';
import { TimeRing } from '@/components/scene/ring';
import type { Me } from '@/lib/queue/player';
import { ScoreBoard } from './score-board';
import { Screen } from './screen';

const HURRY_SECONDS = 10;

function TimeLeft({ left, whole }: { left: number; whole: number }) {
  const seconds = Math.ceil(left / 1000);
  const hurry = seconds <= HURRY_SECONDS;
  return (
    <div className="relative aspect-square w-full max-w-[min(21rem,46svh)] [container-type:inline-size]">
      <TimeRing left={left / whole} color={hurry ? '#ff9473' : '#fff'} track="rgb(255 255 255 / 0.18)" className="absolute inset-0" />
      <p role="timer" className="absolute inset-0 flex items-center justify-center font-display">
        <span key={hurry ? seconds : 'calm'} className={`crayon text-[62cqw] leading-none ${hurry ? 'pop text-[#ff9473]' : ''}`}>{seconds}</span>
      </p>
    </div>
  );
}

function Countdown({ name, seconds, notice }: { name: string; seconds: number; notice: ReactNode }) {
  return (
    <Screen scene="sunset">
      <p className="text-lg font-bold">{name}님</p>
      <h1 className="crayon -ml-1 font-display text-[min(23vw,6.5rem)] leading-[1.05]">준비하세요</h1>
      {notice}
      <div className="flex flex-1 items-center justify-center">
        <p role="timer" key={seconds} className="pop crayon font-display text-[min(85vw,26rem,56svh)] leading-none text-white over-art">{seconds}</p>
      </div>
    </Screen>
  );
}

export function Playing({ me, now, notice }: { me: Me; now: number; notice: ReactNode }) {
  const time = useServerTime(now, 100);
  const goAt = me.goAt ?? 0;
  const left = me.status === 'scoring' ? 0 : Math.max(0, me.deadline! - time);

  if (time < goAt && me.status === 'playing') return <Countdown name={me.name} seconds={Math.ceil((goAt - time) / 1000)} notice={notice} />;
  return (
    <Screen scene="night">
      <p className="text-lg font-bold">{me.name}님</p>
      <h1 className="crayon -ml-1 font-display text-[min(17vw,5rem)] leading-tight">{left ? '게임 중이에요' : '시간이 끝났어요'}</h1>
      {!left && <p className="mt-1 text-lg font-semibold">심판이 점수를 확정하면 결과가 여기에 나와요.</p>}
      {notice}
      <div className="flex flex-1 items-center justify-center py-4">
        {left > 0 && <TimeLeft left={left} whole={me.deadline! - goAt} />}
      </div>
      <section aria-label="지금 점수" className="sheet taped px-5 pt-5 pb-4">
        <ScoreBoard landing={me.live?.landing ?? null} obstacle={me.live?.obstacle ?? 0} />
      </section>
    </Screen>
  );
}
