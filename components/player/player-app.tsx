'use client';

import { useEffect, useState, type ReactNode } from 'react';
import { ConfirmButton } from '@/components/live/confirm-button';
import { useLive } from '@/components/live/use-live';
import { PadScene } from '@/components/pad/scene';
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
    <div className="ticket flex rounded-3xl bg-white text-ink">
      <div className="min-w-0 flex-1 px-5 py-4">
        <p className="text-xl leading-snug font-extrabold">{me.name}</p>
        <p className="tabular-nums">{me.number}</p>
        <p className="mt-1 text-sm text-muted">다른 폰에서 볼 때 써요</p>
      </div>
      <div className="flex w-[9.5rem] shrink-0 flex-col items-center justify-center border-l-2 border-dashed border-line">
        <p className="text-sm font-semibold">복구 번호</p>
        <p className="font-display text-[2.6rem] leading-tight tracking-wider">{me.code}</p>
      </div>
    </div>
  );
}

function Waiting({ view, me, busy, act, notice, pushKey }: ScreenProps) {
  return (
    <Screen color="#2b3fe0" dark>
      <p className="text-lg">{me.name}님, 줄을 섰어요.</p>
      <h1 className="font-display text-[5.25rem] leading-[1.1]" aria-live="polite">앞에 {me.ahead}명</h1>
      <p className="mt-1 text-lg">
        {me.ahead <= 1 ? '지금 하는 사람이 끝나면 바로 차례예요. 드론 앞으로 와 주세요.' : '창을 닫아도 순서는 그대로예요.'}
      </p>
      {me.noShows > 0 && (
        <p className="mt-4 rounded-2xl bg-mark px-4 py-3 font-semibold text-ink">
          시간 안에 시작하지 않아서 맨 뒤로 갔어요. {view.noShowLimit - me.noShows <= 1 ? '한 번 더 놓치면 줄에서 빠져요.' : ''}
        </p>
      )}
      {notice}
      <PadScene ahead={me.ahead} className="mx-auto my-auto w-full max-w-[46dvh]" />
      <NotifyCard pushKey={pushKey} code={me.code} nearAhead={view.nearAhead} />
      <div className="mt-5"><Ticket me={me} /></div>
      <div className="mt-3 text-center">
        <ConfirmButton
          label="줄에서 빠지기" question="순서와 내 정보가 지워져요." yes="빠지기" disabled={busy} onConfirm={() => void act('DELETE')}
          className={`px-4 py-2 ${textButton}`}
        />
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
      <Screen color="#2b3fe0" dark wide>
        <div className="grid flex-1 content-start lg:grid-cols-[1.15fr_1fr] lg:content-center lg:items-center lg:gap-14">
          <div>
            <h1 className="font-display text-[clamp(3rem,14vw,5rem)] leading-[1.12]">드론을 띄워<br />가운데에 착지</h1>
            <p className="mt-3 max-w-md text-lg">차례가 되면 드론을 조종해 착지판에 내려놓으세요. 가운데에 가까울수록 점수가 높아요.</p>
            <PadScene className="-mx-3 -mt-3 -mb-7 sm:mx-auto sm:max-w-md lg:mx-0 lg:mt-0 lg:mb-0 lg:max-w-[25rem]" />
          </div>
          <div className="relative">
            <JoinForm open={open} waiting={view.waiting} onView={show} />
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
        <p role="alert" className="mt-4 rounded-2xl bg-stop px-4 py-3 font-semibold text-white">인터넷이 끊겨서 지금 순서가 아닐 수 있어요. 다시 연결하고 있어요.</p>
      )}
      {message && <p role="alert" className="mt-4 rounded-2xl bg-stop px-4 py-3 font-semibold text-white">{message}</p>}
    </>
  );
  const props = { view, me, busy, act, notice, pushKey };
  if (me.status === 'waiting') return <Waiting {...props} />;
  if (me.status === 'called') return <Called {...props} />;
  if (me.status === 'playing' || me.status === 'scoring') return <Playing me={me} now={view.now} notice={notice} />;
  return <Ended {...props} />;
}
