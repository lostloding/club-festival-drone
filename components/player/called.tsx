'use client';

import { Digits } from '@/components/live/digits';
import { ConfirmButton } from '@/components/live/confirm-button';
import { useServerTime } from '@/components/live/use-server-time';
import { TimeRing } from '@/components/scene/ring';
import type { ScreenProps } from './player-app';
import { Screen } from './screen';

const minutes = (ms: number) => (ms % 60_000 ? `${Math.round(ms / 1000)}초` : `${ms / 60_000}분`);

export function Called({ view, me, busy, act, notice }: ScreenProps) {
  const left = Math.max(0, me.deadline! - useServerTime(view.now));
  const seconds = Math.ceil(left / 1000);
  return (
    <Screen scene="sunset">
      <p className="text-lg font-bold">{me.name}님</p>
      <h1 className="crayon -ml-1 font-display text-[min(20vw,6rem)] leading-[1.05]" role="alert">내 차례예요</h1>
      <p className="mt-2 text-lg leading-snug font-semibold">
        드론 앞에 서서 시작을 누르세요. {minutes(view.noShowMs)} 안에 누르지 않으면 {me.miss === 'back' ? '맨 뒤로 가요.' : '줄에서 빠져요.'}
      </p>
      {notice}
      <div className="flex flex-1 flex-col items-center justify-center py-5">
        <div className="relative aspect-square w-full max-w-[min(21rem,46svh)] [@media(max-height:26rem)]:max-w-[34svh]">
          <span className="octagon absolute inset-0 bg-white" aria-hidden="true" />
          <TimeRing left={left / view.noShowMs} color="#17181d" track="#dde3ec" className="absolute inset-0" />
          <button onClick={() => void act('POST')} disabled={busy} className="start-button absolute inset-[11%] [container-type:inline-size] touch-manipulation text-white disabled:opacity-60">
            <span className="crayon relative block font-display text-[42cqw] leading-none">시작</span>
          </button>
        </div>
        <p role="timer" className="sheet -mt-5 rotate-[-2deg] px-5 pt-1.5 pb-1 font-display text-6xl leading-none">
          <Digits>{`${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`}</Digits>
        </p>
      </div>
      <div className="text-center">
        <ConfirmButton
          label="못 해요, 줄에서 빠지기" question="다음 사람을 바로 불러요." yes="빠지기" disabled={busy} onConfirm={() => void act('DELETE')}
          className="rounded-md bg-white px-4 py-2 font-semibold"
        />
      </div>
    </Screen>
  );
}
