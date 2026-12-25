'use client';

import type { ReactNode } from 'react';
import { Countdown } from '@/components/live/countdown';
import { useLive } from '@/components/live/use-live';
import { Screen } from '@/components/player/screen';
import { Drone } from '@/components/scene/cutouts';
import type { CallView } from '@/lib/queue/call-view';
import { useBoardAwake } from './use-board-awake';

function headline({ turn, open, paused, waiting }: CallView): [string, string] {
  if (turn?.status === 'called') return ['지금 차례', '드론 앞에 서서 폰에서 시작을 눌러 주세요.'];
  if (turn?.status === 'playing') return ['게임 중', '가운데에 가까이 내릴수록 점수가 높아요.'];
  if (turn) return ['점수 매기는 중', '심판이 점수를 확정하면 다음 사람을 불러요.'];
  if (paused) return ['잠시 쉬어요', waiting ? '순서는 그대로예요. 다시 시작하면 차례대로 불러요.' : '곧 다시 시작해요.'];
  return open ? ['바로 할 수 있어요', 'QR을 찍고 줄을 서면 바로 차례예요.'] : ['접수 전이에요', '접수가 열리면 이 화면이 바뀌어요.'];
}

export function CallBoard({ initial, children }: { initial: CallView; children: ReactNode }) {
  const { view, link } = useLive('/api/call', initial);
  useBoardAwake();
  const { turn, next, waiting, now } = view;
  const [title, text] = headline(view);
  return (
    <Screen scene={turn?.status === 'called' ? 'sunset' : turn ? 'night' : 'day'} wide>
      <div className="grid flex-1 content-start gap-x-14 gap-y-7 lg:grid-cols-[minmax(0,1fr)_24rem] lg:content-stretch">
        <div className="flex flex-col lg:justify-center" aria-live="polite">
          <h1 className="crayon -ml-1 font-display text-[min(19vw,8.5rem)] leading-none">{title}</h1>
          {turn ? (
            <div className="sheet taped mt-8 px-6 pt-8 pb-5 lg:px-10">
              <div className="flex flex-wrap items-end justify-between gap-x-6">
                <div>
                  <p className="text-[min(12vw,6.5rem)] leading-tight font-extrabold">{turn.name}</p>
                  <p className="text-[min(7vw,3.2rem)] leading-tight font-semibold tabular-nums">{turn.number}</p>
                </div>
                {turn.status !== 'scoring' && <Countdown deadline={turn.deadline} goAt={turn.goAt} now={now} className="text-[min(20vw,9rem)]" />}
              </div>
              <p className="mt-3 text-xl leading-snug font-bold lg:text-3xl">{text}</p>
            </div>
          ) : (
            <>
              <p className="over-art mt-3 text-xl font-bold lg:text-3xl">{text}</p>
              <Drone className="hover-drone my-8 w-[min(52vw,20rem)] lg:ml-[18%]" />
            </>
          )}
          {link === 'off' && <p role="alert" className="mt-3 rounded-md bg-stop px-4 py-2 text-lg font-semibold text-white">연결이 끊겼어요. 다시 연결하고 있어요.</p>}
        </div>
        <div className="flex flex-col gap-7 lg:justify-center">
          <section className="sheet px-6 py-5" aria-labelledby="next">
            <div className="flex items-baseline justify-between gap-3">
              <h2 id="next" className="font-display text-5xl leading-tight">다음</h2>
              <p className="text-lg font-semibold">기다리는 사람 {waiting}명</p>
            </div>
            {next.length ? (
              <ol className="mt-2 divide-y divide-line">
                {next.map(({ number, name }, index) => (
                  <li key={number} className={`flex items-baseline gap-4 py-2 ${index ? 'text-xl' : 'text-3xl'}`}>
                    <span className="w-[1.1em] font-display text-[1.3em] leading-none">{index + 1}</span>
                    <strong className="mr-auto">{name}</strong>
                    <span className="tabular-nums">{number}</span>
                  </li>
                ))}
              </ol>
            ) : <p className="mt-2 text-lg">기다리는 사람이 없어요.</p>}
          </section>
          {children}
        </div>
      </div>
    </Screen>
  );
}
