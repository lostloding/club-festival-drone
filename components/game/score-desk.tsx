'use client';

import { Minus, Plus } from 'lucide-react';
import type { ReactNode } from 'react';
import { useGame } from '@/components/admin/admin-live';
import { CameraStage } from '@/components/camera/camera-stage';
import { useCamera } from '@/components/camera/camera-provider';
import type { LandingPoints } from '@/lib/board/types';
import { LinkNotice } from '@/components/live/link-notice';
import { plain, signed, total, type LandingBy } from '@/lib/game/game';
import { LandingPicker } from './landing-picker';

const clock = new Intl.DateTimeFormat('ko-KR', { timeZone: 'Asia/Seoul', hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false });

type VerdictProps = { chosen: LandingPoints | null; chosenBy: LandingBy | null; onPick: (points: LandingPoints) => void; onAuto: () => void };

function CameraVerdict({ chosen, chosenBy, onPick, onAuto }: VerdictProps) {
  const { modelStatus, board, landing, here, settings, updateSettings } = useCamera();
  const auto = settings.autoScore;
  const byJudge = chosenBy === 'judge';
  let text = auto ? '드론이 판 위에 멈추면 점수가 바로 들어가요.' : '드론이 판 위에 멈추면 몇 점 자리인지 알려 드려요.';
  if (modelStatus === 'loading') text = '인식을 준비하고 있어요.';
  else if (modelStatus !== 'ready') text = '인식을 쓸 수 없어요. 착지 점수를 직접 골라 주세요.';
  else if (!board) text = '착지판을 찾고 있어요. 테이프 네 줄이 다 보이게 하고 드론은 잠깐 치워 주세요.';
  else if (landing) text = `${landing.points}점 자리에 내렸어요.`;
  else if (here) text = `드론이 ${here}점 자리 위에 있어요.`;
  const canPick = landing && landing.points !== chosen && (!auto || byJudge);

  return (
    <div className="rounded-xl bg-white px-5 py-3">
      <div role="status" className="flex min-h-12 items-center justify-between gap-4">
        <p className={landing ? 'text-xl font-extrabold' : ''}>{text}</p>
        {canPick && (
          <button onClick={() => onPick(landing.points)} className="shrink-0 rounded-lg bg-mark px-5 py-2.5 font-bold hover:bg-ink hover:text-white">
            {landing.points}점 넣기
          </button>
        )}
      </div>
      <div className="flex min-h-10 flex-wrap items-center justify-between gap-x-4 border-t border-line pt-2">
        <label className="flex cursor-pointer items-center gap-3 font-semibold">
          <input type="checkbox" className="size-5" checked={auto} onChange={(event) => updateSettings({ autoScore: event.target.checked })} />
          착지 점수 자동으로 넣기
        </label>
        {auto && byJudge && (
          <p className="text-sm">
            심판이 고른 점수라 카메라가 바꾸지 않아요.{' '}
            <button onClick={onAuto} className="font-bold text-pad underline underline-offset-4">카메라에 맡기기</button>
          </p>
        )}
      </div>
    </div>
  );
}

export function ScoreDesk({ children }: { children: ReactNode }) {
  const { game, act, link, message, sending } = useGame();
  const { status } = useCamera();
  const pick = (points: LandingPoints) => void act({ type: 'landing', points: game.landing === points ? null : points, by: 'judge' });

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

        <LinkNotice link={link} message={message} off="연결이 끊겨서 다른 심판의 점수가 보이지 않아요." />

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
            onClick={() => void act({ type: 'finish' })}
            disabled={game.landing === null || sending}
            className="w-full rounded-lg bg-ink px-4 py-3.5 text-lg font-bold text-white hover:bg-pad-deep disabled:bg-line disabled:text-ink"
          >
            {game.landing === null ? '착지한 자리를 골라 주세요' : '점수 확정하고 다음 게임'}
          </button>
        </div>
      </div>

      <div className="space-y-4">
        {status === 'live' && <CameraVerdict chosen={game.landing} chosenBy={game.landingBy} onPick={pick} onAuto={() => void act({ type: 'auto' })} />}
        <CameraStage />
        {game.recent.length > 0 && (
          <section aria-labelledby="recent">
            <h2 id="recent" className="mt-6 mb-2 text-lg font-bold">지난 게임</h2>
            <ol className="divide-y divide-line">
              {game.recent.map((result) => (
                <li key={result.number} className="flex items-baseline gap-4 py-2">
                  <span>{result.number}번째 {result.player ? result.player.name : '연습'}</span>
                  <span className="text-muted">착지 {result.landing}, 장애물 {signed(result.obstacle)}</span>
                  <strong className="ml-auto text-lg tabular-nums">{plain(total(result))}점</strong>
                </li>
              ))}
            </ol>
          </section>
        )}
        {children}
      </div>
    </div>
  );
}
