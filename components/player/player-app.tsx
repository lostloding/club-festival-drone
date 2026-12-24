'use client';

import { useEffect, useState, type ReactNode } from 'react';
import { LandingPad } from '@/components/landing-pad';
import { ConfirmButton } from '@/components/live/confirm-button';
import { Countdown } from '@/components/live/countdown';
import { useLive } from '@/components/live/use-live';
import { isActive, type Me, type PlayerView } from '@/lib/queue/player';
import { JoinForm } from './join-form';

const CLOSED_CHECK_MS = 15_000;
const screen = 'flex min-h-dvh flex-col px-6 pt-[max(2rem,env(safe-area-inset-top))] pb-[max(1.5rem,env(safe-area-inset-bottom))]';
const column = 'mx-auto flex w-full max-w-md flex-1 flex-col';
const signed = (value: number) => (value > 0 ? `+${value}` : value < 0 ? `−${-value}` : '0');
const plain = (value: number) => (value < 0 ? `−${-value}` : String(value));

function Code({ code, className }: { code: string; className: string }) {
  return (
    <div className={`flex items-center justify-between gap-4 rounded-2xl px-5 py-3 ${className}`}>
      <div>
        <p className="font-bold">복구 번호</p>
        <p className="text-sm">다른 폰에서 볼 때 학번과 함께 적어요.</p>
      </div>
      <p className="shrink-0 text-4xl font-extrabold tracking-wider whitespace-nowrap tabular-nums">{code}</p>
    </div>
  );
}

const minutes = (ms: number) => (ms % 60_000 ? `${Math.round(ms / 1000)}초` : `${ms / 60_000}분`);

type Act = (method: 'POST' | 'DELETE') => Promise<void>;
type ScreenProps = { view: PlayerView; me: Me; busy: boolean; act: Act; notice: ReactNode };

function Waiting({ view, me, busy, act, notice }: ScreenProps) {
  return (
    <main className={`${screen} bg-pad text-white`}>
      <div className={column}>
        <p className="text-lg">{me.name}님, 줄을 섰어요.</p>
        <h1 className="mt-1 text-6xl font-extrabold" aria-live="polite">앞에 {me.ahead}명</h1>
        <p className="mt-3 text-lg">
          {me.ahead <= 1 ? '지금 하는 사람이 끝나면 바로 차례예요. 드론 앞으로 와 주세요.' : '창을 닫아도 순서는 그대로예요. 가끔 열어서 확인해 주세요.'}
        </p>
        {me.noShows > 0 && (
          <p className="mt-4 rounded-xl bg-mark px-4 py-3 font-semibold text-ink">
            시간 안에 시작하지 않아서 맨 뒤로 갔어요. {view.noShowLimit - me.noShows <= 1 ? '한 번 더 놓치면 줄에서 빠져요.' : ''}
          </p>
        )}
        {notice}
        <div className="flex flex-1 items-center justify-center py-4">
          <LandingPad ahead={me.ahead} className="w-full max-w-80" />
        </div>
        <Code code={me.code} className="bg-pad-deep" />
        <div className="mt-4 text-center">
          <ConfirmButton
            label="줄에서 빠지기" question="순서와 내 정보가 지워져요." yes="빠지기" disabled={busy} onConfirm={() => void act('DELETE')}
            className="rounded-lg px-4 py-2 font-semibold underline underline-offset-4"
          />
        </div>
      </div>
    </main>
  );
}

function Called({ view, me, busy, act, notice }: ScreenProps) {
  return (
    <main className={`${screen} bg-mark text-ink`}>
      <div className={column}>
        <p className="text-lg font-semibold">{me.name}님</p>
        <h1 className="mt-1 text-6xl font-extrabold" role="alert">내 차례예요</h1>
        <p className="mt-3 text-lg">드론 앞에 서서 준비가 되면 시작을 눌러 주세요.</p>
        {notice}
        <div className="flex flex-1 flex-col items-center justify-center py-6">
          <Countdown deadline={me.deadline!} now={view.now} className="text-[7rem] leading-none font-extrabold tracking-tight" />
          <p className="mt-4 text-center font-semibold">
            {minutes(view.noShowMs)} 안에 누르지 않으면 {view.noShowLimit - me.noShows <= 1 ? '줄에서 빠져요.' : '맨 뒤로 가요.'}
          </p>
        </div>
        <button
          onClick={() => void act('POST')} disabled={busy}
          className="min-h-24 w-full touch-manipulation rounded-3xl bg-ink text-4xl font-extrabold text-white hover:bg-pad-deep disabled:opacity-60"
        >
          시작
        </button>
        <div className="mt-4 text-center">
          <ConfirmButton
            label="못 해요, 줄에서 빠지기" question="다음 사람을 바로 불러요." yes="빠지기" disabled={busy} onConfirm={() => void act('DELETE')}
            className="rounded-lg px-4 py-2 font-semibold underline underline-offset-4"
          />
        </div>
      </div>
    </main>
  );
}

function Playing({ me, notice }: ScreenProps) {
  return (
    <main className={`${screen} bg-pad text-white`}>
      <div className={column}>
        <p className="text-lg">{me.name}님</p>
        <h1 className="mt-1 text-6xl font-extrabold">게임 중이에요</h1>
        <p className="mt-3 text-lg">폰을 내려놓고 드론을 조종하세요. 심판이 점수를 확정하면 여기에 나와요.</p>
        {notice}
        <div className="flex flex-1 items-center justify-center py-4">
          <LandingPad ahead={0} className="w-full max-w-96" />
        </div>
      </div>
    </main>
  );
}

const endings = {
  noShow: ['줄에서 빠졌어요', '제한 시간 안에 시작하지 않아서 다음 사람에게 넘어갔어요.'],
  cancelled: ['줄에서 빠졌어요', '운영진이 줄에서 뺐어요. 이유는 부스에서 물어봐 주세요.'],
} as const;

function Ended({ me, busy, act, notice }: ScreenProps) {
  const [title, text] = endings[me.status === 'noShow' ? 'noShow' : 'cancelled'];
  const score = me.result && me.result.landing + me.result.obstacle;
  return (
    <main className={`${screen} bg-sky`}>
      <div className={column}>
        <p className="text-lg">{me.name}님</p>
        {me.result && score !== null ? (
          <>
            <h1 className="mt-1 text-4xl font-extrabold">{plain(score)}점을 얻었어요</h1>
            <div className="mt-6 rounded-3xl bg-pad p-6 text-white">
              <p className="text-center text-[8rem] leading-none font-extrabold tracking-tight tabular-nums" aria-hidden="true">{plain(score)}</p>
              <dl className="mt-6 grid grid-cols-2 gap-3 text-center">
                <div className="rounded-xl bg-pad-deep py-3"><dt>착지</dt><dd className="text-3xl font-extrabold">{me.result.landing}</dd></div>
                <div className="rounded-xl bg-pad-deep py-3"><dt>장애물</dt><dd className="text-3xl font-extrabold">{signed(me.result.obstacle)}</dd></div>
              </dl>
            </div>
          </>
        ) : (
          <>
            <h1 className="mt-1 text-4xl font-extrabold">{title}</h1>
            <p className="mt-3 text-lg">{text}</p>
          </>
        )}
        {notice}
        <div className="mt-auto pt-8">
          <button onClick={() => void act('DELETE')} disabled={busy} className="w-full rounded-2xl bg-ink px-5 py-4 text-xl font-extrabold text-white hover:bg-pad-deep disabled:opacity-60">
            다시 줄 서기
          </button>
          <p className="mt-3 text-center text-muted">
            이 폰에서 내 정보를 지우고 처음 화면으로 가요. 다른 사람도 등록할 수 있어요.{me.result && ' 점수는 순위에 남아요.'}
          </p>
        </div>
      </div>
    </main>
  );
}

const isInLine = ({ me }: PlayerView) => Boolean(me && isActive(me.status));

export function PlayerApp({ initial, children }: { initial: PlayerView; children: ReactNode }) {
  const { view, link, accept } = useLive('/api/me', initial, isInLine);
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);
  const { me, open } = view;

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
      <main className={`${screen} bg-pad text-white`}>
        <div className="mx-auto grid w-full max-w-5xl flex-1 content-start gap-8 lg:grid-cols-2 lg:content-center lg:items-center lg:gap-16">
          <div>
            <h1 className="text-[clamp(2.75rem,12vw,5rem)] leading-[1.1] font-extrabold">드론을 띄워<br />가운데에 착지</h1>
            <p className="mt-4 max-w-sm text-lg">줄을 서고, 차례가 되면 드론을 조종해 착지판에 내려놓으세요.</p>
            {open && <p className="mt-4 font-semibold">{view.waiting ? `지금 ${view.waiting}명이 줄을 서 있어요.` : '지금 줄을 서면 바로 할 수 있어요.'}</p>}
            <LandingPad ahead={7} className="mt-8 hidden w-full max-w-sm lg:block" />
          </div>
          <JoinForm open={open} onView={show} />
        </div>
        {children}
      </main>
    );
  }

  const notice = (
    <>
      {link === 'off' && isInLine(view) && (
        <p role="alert" className="mt-4 rounded-xl bg-stop px-4 py-3 text-white">인터넷이 끊겨서 지금 순서가 아닐 수 있어요. 다시 연결하고 있어요.</p>
      )}
      {message && <p role="alert" className="mt-4 rounded-xl bg-stop px-4 py-3 text-white">{message}</p>}
    </>
  );
  const props = { view, me, busy, act, notice };
  if (me.status === 'waiting') return <Waiting {...props} />;
  if (me.status === 'called') return <Called {...props} />;
  if (me.status === 'playing') return <Playing {...props} />;
  return <Ended {...props} />;
}
