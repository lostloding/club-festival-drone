'use client';

import { useEffect, useState, type ReactNode } from 'react';
import { ConfirmButton } from '@/components/live/confirm-button';
import { useLive } from '@/components/live/use-live';
import { Drone } from '@/components/scene/cutouts';
import { textButton } from '@/components/ui';
import { isActive, type Me, type PlayerView } from '@/lib/queue/player';
import { Called } from './called';
import { Ended } from './ended';
import { JoinForm } from './join-form';
import { NotifyCard, OutsideNotice } from './notify-card';
import { Playing } from './playing';
import { Screen } from './screen';
import { useAttention, useAwake } from './use-attention';

const CLOSED_CHECK_MS = 15_000;

type Act = (method: 'POST' | 'DELETE') => Promise<void>;
export type ScreenProps = { view: PlayerView; me: Me; busy: boolean; act: Act; notice: ReactNode; pushKey: string };

function Ticket({ me }: { me: Me }) {
  return (
    <div className="ticket flex bg-mark text-ink">
      <div className="min-w-0 flex-1 px-4 py-3">
        <p className="text-xl leading-snug font-extrabold">{me.name}</p>
        <p className="tabular-nums">{me.number}</p>
      </div>
      <div className="flex w-36 shrink-0 flex-col items-center justify-center border-l-2 border-dashed border-ink/40 py-2">
        <p className="text-sm font-semibold">복구 번호</p>
        <p className="font-display text-[2.6rem] leading-none tracking-wider">{me.code}</p>
      </div>
    </div>
  );
}

// 앞사람이 줄수록 드론이 가까이 내려온다.
const flights = [
  { top: '34%', left: '46%', width: '11.5rem' },
  { top: '30%', left: '48%', width: '9.5rem' },
  { top: '22%', left: '52%', width: '8rem' },
  { top: '10%', left: '56%', width: '6.5rem' },
];
const flight = (ahead: number) => flights[ahead <= 1 ? 0 : ahead <= 3 ? 1 : ahead <= 8 ? 2 : 3];

function Waiting({ view, me, busy, act, notice, pushKey }: ScreenProps) {
  return (
    <Screen scene="day">
      <p className="text-lg font-bold">{me.name}님, 줄을 섰어요</p>
      <h1 className="crayon -ml-1 font-display text-[min(27vw,7.5rem)] leading-[1.05]" aria-live="polite">{me.ahead ? `앞에 ${me.ahead}명` : '다음 차례'}</h1>
      <div className="relative min-h-[max(17rem,40svh)] flex-1" aria-hidden="true">
        <div className="absolute transition-all duration-1000 ease-out" style={flight(me.ahead)}><Drone className="hover-drone w-full" /></div>
      </div>
      <div className="sheet taped px-5 pt-6 pb-4">
        <p className="text-lg leading-snug font-semibold">
          {view.paused ? '게임을 잠시 쉬고 있어요. 순서는 그대로이고, 다시 시작하면 알려 드려요.' : me.ahead <= 1 ? '지금 하는 사람이 끝나면 바로 차례예요. 드론 앞으로 와 주세요.' : '창을 닫아도 순서는 그대로예요.'}
        </p>
        {me.noShows > 0 && (
          <p className="mt-2 font-semibold text-stop">
            차례를 놓친 적이 {me.noShows}번 있어요.{me.miss === 'out' && ' 또 놓치면 줄에서 빠져요.'}{me.miss === 'ban' && ' 또 놓치면 줄에서 빠지고 다시 설 수 없어요.'}
          </p>
        )}
        {notice}
        <NotifyCard pushKey={pushKey} code={me.code} nearAhead={view.nearAhead} />
        <div className="mt-4"><Ticket me={me} /></div>
        <p className="mt-2 text-sm text-muted">다른 폰에서 내 순서를 볼 때 복구 번호를 써요.</p>
        <div className="mt-1 text-center">
          <ConfirmButton
            label="줄에서 빠지기" question="순서가 사라져요." yes="빠지기" disabled={busy} onConfirm={() => void act('DELETE')}
            className={`px-4 py-2 ${textButton}`}
          />
        </div>
      </div>
    </Screen>
  );
}

const isInLine = ({ me }: PlayerView) => Boolean(me && isActive(me.status));

type AppProps = { initial: PlayerView; pushKey: string; children: ReactNode };

export function PlayerApp({ initial, pushKey, children }: AppProps) {
  const { view, link, accept } = useLive('/api/me', initial, isInLine);
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);
  const { me, open } = view;
  useAttention(me?.status ?? null);
  useAwake(isInLine(view));

  function show(next: PlayerView) {
    accept(next);
    window.scrollTo(0, 0);
  }

  // 접수를 기다리는 사람은 줄에 없어서 실시간 연결 대신 가끔 물어본다.
  useEffect(() => {
    if (me) return;
    const look = async () => {
      if (document.hidden) return;
      const body = await fetch('/api/me').then((response) => (response.ok ? response.json() : null)).catch(() => null);
      if (body) accept(body.view);
    };
    const timer = open ? undefined : setInterval(look, CLOSED_CHECK_MS);
    document.addEventListener('visibilitychange', look);
    return () => {
      clearInterval(timer);
      document.removeEventListener('visibilitychange', look);
    };
  }, [accept, me, open]);

  const act: Act = async (method) => {
    setBusy(true);
    setMessage('');
    try {
      const response = await fetch('/api/me', { method, signal: AbortSignal.timeout(15_000) });
      const body = await response.json();
      if (body.view) show(body.view);
      if (!response.ok) setMessage(body.message);
    } catch {
      setMessage('연결이 고르지 않아요. 다시 눌러 주세요.');
    }
    setBusy(false);
  };

  if (!me) {
    return (
      <Screen scene="day" wide>
        <div className="grid flex-1 content-start lg:grid-cols-[1.2fr_26rem] lg:content-center lg:gap-16">
          <div className="relative min-h-[max(27rem,54svh)] lg:min-h-[36rem]">
            <h1 className="crayon -ml-1 font-display text-[min(18.5vw,7.5rem,21svh)] leading-[1.08]">드론을 띄워<br />가운데에 착지</h1>
            <p className="mt-3 max-w-[19rem] text-lg leading-relaxed font-bold over-art lg:max-w-md lg:text-xl">
              차례가 되면 착지판에 내려놓으세요. 가운데에 가까울수록 점수가 높아요.
            </p>
            <Drone className="hover-drone absolute right-2 bottom-[8%] w-36 sm:right-[12%] sm:w-52 lg:right-[4%] lg:bottom-0 lg:w-60" />
          </div>
          <div className="relative lg:self-center">
            <JoinForm open={open} waiting={view.waiting} rule={view} onView={show} />
            <OutsideNotice />
          </div>
        </div>
        {children}
      </Screen>
    );
  }

  const notice = (
    <>
      {link === 'off' && isInLine(view) && (
        <p role="alert" className="mt-3 rounded-md bg-stop px-4 py-3 font-semibold text-white">인터넷이 끊겨서 지금 순서가 아닐 수 있어요. 다시 연결하고 있어요.</p>
      )}
      {message && <p role="alert" className="mt-3 rounded-md bg-stop px-4 py-3 font-semibold text-white">{message}</p>}
    </>
  );
  const props = { view, me, busy, act, notice, pushKey };
  if (me.status === 'waiting') return <Waiting {...props} />;
  if (me.status === 'called') return <Called {...props} />;
  if (me.status === 'playing' || me.status === 'scoring') return <Playing me={me} now={view.now} notice={notice} />;
  return <Ended {...props} />;
}
