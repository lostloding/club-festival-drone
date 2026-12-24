'use client';

import { Minus, Plus } from 'lucide-react';
import { CameraStage } from '@/components/camera/camera-stage';
import { useCamera } from '@/components/camera/camera-provider';
import type { LandingPoints } from '@/lib/board/types';
import { total, type Game } from '@/lib/game/game';
import { LandingPicker } from './landing-picker';
import { useGame } from './use-game';

const signed = (value: number) => (value > 0 ? `+${value}` : value < 0 ? `−${-value}` : '0');
const plain = (value: number) => (value < 0 ? `−${-value}` : String(value));
const clock = new Intl.DateTimeFormat('ko-KR', { timeZone: 'Asia/Seoul', hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false });

function CameraVerdict({ chosen, onPick }: { chosen: LandingPoints | null; onPick: (points: LandingPoints) => void }) {
  const { modelStatus, board, landing, here } = useCamera();
  let text = '드론이 판 위에 멈추면 몇 점 자리인지 알려 드려요.';
  if (modelStatus === 'loading') text = '인식을 준비하고 있어요.';
  else if (modelStatus !== 'ready') text = '인식을 쓸 수 없어요. 착지 점수를 직접 골라 주세요.';
  else if (!board) text = '착지판을 찾고 있어요. 테이프 네 줄이 다 보이게 하고 드론은 잠깐 치워 주세요.';
  else if (landing) text = `${landing.points}점 자리에 내렸어요.`;
  else if (here) text = `드론이 ${here}점 자리 위에 있어요.`;
  const canPick = landing && landing.points !== chosen;

  return (
    <div role="status" className="flex min-h-16 items-center justify-between gap-4 rounded-xl bg-white px-5 py-2.5">
      <p className={landing ? 'text-xl font-extrabold' : ''}>{text}</p>
      {canPick && (
        <button onClick={() => onPick(landing.points)} className="shrink-0 rounded-lg bg-mark px-5 py-2.5 font-bold hover:bg-ink hover:text-white">
          {landing.points}점 넣기
        </button>
      )}
    </div>
  );
}

export function ScoreDesk({ initial }: { initial: Game }) {
  const { game, act, link, message, sending } = useGame(initial);
  const { status, clearLanding } = useCamera();
  const pick = (points: LandingPoints) => void act({ type: 'landing', points: game.landing === points ? null : points });

  async function finish() {
    if (await act({ type: 'finish' })) clearLanding();
  }

  return (
    <div className="grid items-start gap-6 lg:grid-cols-[24rem_minmax(0,1fr)]">
      <div className="space-y-6">
        <div className="flex items-end justify-between gap-4">
          <div>
            <h1 className="text-2xl font-extrabold">{game.number}번째 게임</h1>
            <p className="text-muted">
              착지 {game.landing ?? '-'}, 장애물 {signed(game.obstacle)}
            </p>
          </div>
          <p className="text-3xl leading-none font-extrabold whitespace-nowrap" aria-live="polite">
            <span className="text-7xl tracking-tight tabular-nums">{plain(total(game))}</span>점
          </p>
        </div>

        {link === 'off' && (
          <p role="alert" className="rounded-xl bg-stop px-4 py-3 text-white">
            연결이 끊겨서 다른 심판의 점수가 보이지 않아요. 다시 연결하고 있어요.
          </p>
        )}
        {link === 'loggedOut' && (
          <p role="alert" className="rounded-xl bg-stop px-4 py-3 text-white">
            로그인이 끝났어요. <a href="/admin/login" className="font-bold underline">다시 로그인하기</a>
          </p>
        )}
        {message && <p role="alert" className="rounded-xl bg-stop px-4 py-3 text-white">{message}</p>}

        <section aria-labelledby="obstacle">
          <div className="mb-2 flex items-baseline justify-between gap-3">
            <h2 id="obstacle" className="text-lg font-bold">장애물 통과</h2>
            <p className="text-sm text-muted" aria-live="polite">
              {game.change && `방금 ${game.change.text} (${clock.format(game.change.at)})`}
            </p>
          </div>
          <div className="grid grid-cols-[1fr_1.6fr] gap-3">
            <button
              aria-label="장애물 점수 1점 빼기"
              onClick={() => void act({ type: 'obstacle', delta: -1 })}
              className="flex min-h-20 touch-manipulation items-center justify-center gap-1 rounded-2xl border-2 border-ink bg-white text-3xl font-extrabold active:bg-line"
            >
              <Minus aria-hidden="true" strokeWidth={3.5} />1
            </button>
            <button
              aria-label="장애물 점수 1점 더하기"
              onClick={() => void act({ type: 'obstacle', delta: 1 })}
              className="flex min-h-20 touch-manipulation items-center justify-center gap-1 rounded-2xl bg-pad text-3xl font-extrabold text-white hover:bg-pad-deep active:bg-ink"
            >
              <Plus aria-hidden="true" strokeWidth={3.5} />1
            </button>
          </div>
        </section>

        <section aria-labelledby="landing">
          <h2 id="landing" className="mb-3 text-lg font-bold">착지한 자리</h2>
          <LandingPicker value={game.landing} onPick={pick} />
        </section>

        <div className="sticky bottom-0 bg-sky pt-2 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
          <button
            onClick={() => void finish()}
            disabled={game.landing === null || sending}
            className="w-full rounded-lg bg-ink px-4 py-3.5 text-lg font-bold text-white hover:bg-pad-deep disabled:bg-line disabled:text-ink"
          >
            {game.landing === null ? '착지한 자리를 골라 주세요' : '점수 확정하고 다음 게임'}
          </button>
        </div>
      </div>

      <div className="space-y-4">
        {status === 'live' && <CameraVerdict chosen={game.landing} onPick={pick} />}
        <CameraStage />
        {game.recent.length > 0 && (
          <section aria-labelledby="recent">
            <h2 id="recent" className="mt-6 mb-2 text-lg font-bold">지난 게임</h2>
            <ol className="divide-y divide-line">
              {game.recent.map((result) => (
                <li key={result.number} className="flex items-baseline gap-4 py-2">
                  <span>{result.number}번째 게임</span>
                  <span className="text-muted">착지 {result.landing}, 장애물 {signed(result.obstacle)}</span>
                  <strong className="ml-auto text-lg tabular-nums">{plain(total(result))}점</strong>
                </li>
              ))}
            </ol>
          </section>
        )}
      </div>
    </div>
  );
}
