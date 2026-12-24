'use client';

import { Digits } from '@/components/live/digits';
import { ConfirmButton } from '@/components/live/confirm-button';
import { useServerTime } from '@/components/live/use-server-time';
import { TimeRing } from '@/components/pad/ring';
import { textButton } from '@/components/ui';
import type { ScreenProps } from './player-app';
import { Screen } from './screen';

const minutes = (ms: number) => (ms % 60_000 ? `${Math.round(ms / 1000)}초` : `${ms / 60_000}분`);

export function Called({ view, me, busy, act, notice }: ScreenProps) {
  const left = Math.max(0, me.deadline! - useServerTime(view.now));
  const seconds = Math.ceil(left / 1000);
  return (
    <Screen color="#ffd02e">
      <p className="text-lg font-semibold">{me.name}님</p>
      <h1 className="font-display text-[min(18vw,4.5rem)] leading-tight" role="alert">내 차례예요</h1>
      <p className="mt-1 text-lg">드론 앞에 서서 준비가 되면 시작을 눌러 주세요.</p>
      {notice}
      <div className="flex flex-1 flex-col items-center justify-center py-4">
        <div className="relative aspect-square w-full max-w-[min(20rem,42dvh)]">
          {[0, 1].map((turn) => (
            <span key={turn} className="beacon octagon absolute inset-0 bg-white/70" style={{ animationDelay: `${turn}s` }} aria-hidden="true" />
          ))}
          <span className="octagon absolute inset-0 bg-mark" aria-hidden="true" />
          <TimeRing left={left / view.noShowMs} color="#12173f" track="rgb(18 23 63 / 0.16)" className="absolute inset-0" />
          <button onClick={() => void act('POST')} disabled={busy} className="group absolute inset-[11%] [container-type:inline-size] touch-manipulation rounded-[4rem] disabled:opacity-60">
            <span className="octagon absolute inset-0 top-3 bg-pad-deep" aria-hidden="true" />
            <span className="octagon absolute inset-0 bottom-3 flex items-center justify-center bg-pad font-display text-[36cqw] leading-none text-white transition-transform duration-75 group-hover:bg-[#3d50ee] group-active:translate-y-2">
              시작
            </span>
          </button>
        </div>
        <p role="timer" className="relative mt-5 font-display text-6xl leading-none">
          <Digits>{`${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`}</Digits>
        </p>
        <p className="relative mt-3 text-center font-semibold">
          {minutes(view.noShowMs)} 안에 누르지 않으면 {view.noShowLimit - me.noShows <= 1 ? '줄에서 빠져요.' : '맨 뒤로 가요.'}
        </p>
      </div>
      <div className="text-center">
        <ConfirmButton
          label="못 해요, 줄에서 빠지기" question="다음 사람을 바로 불러요." yes="빠지기" disabled={busy} onConfirm={() => void act('DELETE')}
          className={`px-4 py-2 ${textButton}`}
        />
      </div>
    </Screen>
  );
}
