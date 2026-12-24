'use client';

import type { ReactNode } from 'react';
import { useServerTime } from '@/components/live/use-server-time';
import { TimeRing } from '@/components/pad/ring';
import type { Me } from '@/lib/queue/player';
import { ScoreBoard } from './score-board';
import { Screen } from './screen';

const HURRY_SECONDS = 10;

function TimeLeft({ left, whole }: { left: number; whole: number }) {
  const seconds = Math.ceil(left / 1000);
  const hurry = seconds <= HURRY_SECONDS;
  return (
    <div className="relative aspect-square w-full max-w-[min(20rem,48dvh)] [container-type:inline-size]">
      <TimeRing left={left / whole} color={hurry ? '#ff8062' : '#ffd02e'} track="rgb(255 255 255 / 0.12)" className="absolute inset-0" />
      <p role="timer" className="absolute inset-0 flex items-baseline justify-center pt-[24%] font-display">
        <span key={hurry ? seconds : 'calm'} className={`text-[42cqw] leading-none ${hurry ? 'pop text-[#ff8062]' : ''}`}>{seconds}</span>
        <span className="text-3xl">초</span>
      </p>
    </div>
  );
}

function Countdown({ name, seconds, notice }: { name: string; seconds: number; notice: ReactNode }) {
  return (
    <Screen color="#ffd02e">
      <p className="text-lg font-semibold">{name}님</p>
      <h1 className="font-display text-[min(18vw,4.5rem)] leading-tight">준비하세요</h1>
      {notice}
      <div className="flex flex-1 items-center justify-center">
        <div className="octagon flex aspect-square w-full max-w-[min(20rem,48dvh)] [container-type:inline-size] items-center justify-center bg-ink text-mark">
          <p role="timer" key={seconds} className="pop font-display text-[70cqw] leading-none">{seconds}</p>
        </div>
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
    <Screen color="#12173f" dark>
      <p className="text-lg">{me.name}님</p>
      <h1 className="font-display text-5xl leading-tight">{left ? '게임 중이에요' : '시간이 끝났어요'}</h1>
      {!left && <p className="mt-2 text-lg">심판이 점수를 확정하면 결과가 여기에 나와요.</p>}
      {notice}
      {left > 0 && (
        <div className="flex flex-1 items-center justify-center py-5">
          <TimeLeft left={left} whole={me.deadline! - goAt} />
        </div>
      )}
      <section aria-label="지금 점수" className={left ? '' : 'my-auto'}>
        <ScoreBoard landing={me.live?.landing ?? null} obstacle={me.live?.obstacle ?? 0} big={!left} />
      </section>
    </Screen>
  );
}
