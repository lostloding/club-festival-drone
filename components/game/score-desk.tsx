'use client';

import type { ReactNode } from 'react';
import { useGame } from '@/components/admin/admin-live';
import { CameraStage } from '@/components/camera/camera-stage';
import { useCamera } from '@/components/camera/camera-provider';
import type { LandingPoints } from '@/lib/board/types';
import { LinkNotice } from '@/components/live/link-notice';
import { ZoneBadge } from '@/components/pad/zone-badge';
import { markButton, panel, textButton } from '@/components/ui';
import { plain, signed, total, type LandingBy, type Result } from '@/lib/game/game';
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
    <div className="rounded-3xl bg-white px-5 py-3">
      <div role="status" className="flex min-h-12 items-center gap-3">
        {landing && <ZoneBadge points={landing.points} />}
        <p className={`mr-auto ${landing ? 'text-xl font-extrabold' : ''}`}>{text}</p>
        {canPick && (
          <button onClick={() => onPick(landing.points)} className={`shrink-0 px-5 py-2 ${markButton}`}>
            {landing.points}점 넣기
          </button>
        )}
      </div>
      <div className="mt-2 flex min-h-10 flex-wrap items-center justify-between gap-x-4 border-t border-line pt-2">
        <label className="flex cursor-pointer items-center gap-3 font-semibold">
          <input type="checkbox" className="size-5" checked={auto} onChange={(event) => updateSettings({ autoScore: event.target.checked })} />
          착지 점수 자동으로 넣기
        </label>
        {auto && byJudge && (
          <p className="text-sm">
            심판이 고른 점수라 카메라가 바꾸지 않아요.{' '}
            <button onClick={onAuto} className={`text-pad ${textButton}`}>카메라에 맡기기</button>
          </p>
        )}
      </div>
    </div>
  );
}

function Recent({ results }: { results: Result[] }) {
  if (!results.length) return null;
  return (
    <section aria-labelledby="recent" className={panel}>
      <h2 id="recent" className="text-xl font-extrabold">지난 게임</h2>
      <ol className="mt-2 divide-y divide-line">
        {results.map((result) => (
          <li key={result.number} className="flex items-center gap-3 py-2.5">
            <ZoneBadge points={result.landing} className="size-9 text-base" />
            <p className="mr-auto leading-snug">
              <strong className="font-bold">{result.player ? result.player.name : '연습'}</strong>
              <span className="block text-sm text-muted">{result.number}번째 게임, 장애물 {signed(result.obstacle)}</span>
            </p>
            <p className="font-bold"><span className="font-display text-3xl">{plain(total(result))}</span>점</p>
          </li>
        ))}
      </ol>
    </section>
  );
}

export function ScoreDesk({ children }: { children: ReactNode }) {
  const { game, act, link, message, sending } = useGame();
  const { status } = useCamera();
  const pick = (points: LandingPoints) => void act({ type: 'landing', points: game.landing === points ? null : points, by: 'judge' });

  const step = 'flex touch-manipulation items-center justify-center rounded-3xl font-display leading-none';

  return (
    <div className="grid items-start gap-5 lg:grid-cols-[26rem_minmax(0,1fr)]">
      <div className="space-y-4">
        <LinkNotice link={link} message={message} off="연결이 끊겨서 다른 심판의 점수가 보이지 않아요." />
        <div className={`${panel} max-sm:p-4`}>
          <div className="flex items-center justify-between gap-4">
            <div>
              <h1 className="text-xl font-extrabold">{game.number}번째 게임</h1>
              <p className="text-muted">착지 {game.landing ?? '-'}, 장애물 {signed(game.obstacle)}</p>
            </div>
            <p className="font-display text-3xl leading-none whitespace-nowrap" aria-live="polite">
              <span className="text-7xl leading-none">{plain(total(game))}</span>점
            </p>
          </div>

          <div className="mt-3 grid grid-cols-[minmax(0,1fr)_5.5rem] gap-3 sm:grid-cols-[minmax(0,1fr)_7rem]">
            <section aria-labelledby="landing">
              <h2 id="landing" className="mb-1 font-bold">착지</h2>
              <LandingPicker value={game.landing} onPick={pick} />
            </section>
            <section aria-labelledby="obstacle" className="flex flex-col">
              <h2 id="obstacle" className="mb-1 font-bold">장애물</h2>
              <button aria-label="장애물 점수 1점 더하기" onClick={() => void act({ type: 'obstacle', delta: 1 })} className={`press flex-[1.7] bg-pad text-5xl text-white [--edge:var(--color-pad-deep)] hover:bg-[#3d50ee] ${step}`}>
                +1
              </button>
              <button aria-label="장애물 점수 1점 빼기" onClick={() => void act({ type: 'obstacle', delta: -1 })} className={`press mt-3.5 mb-1.5 flex-1 bg-sky text-4xl [--edge:var(--color-line)] hover:bg-haze ${step}`}>
                −1
              </button>
            </section>
          </div>
          <p className="mt-2 min-h-6 text-sm leading-6 text-muted" aria-live="polite">
            {game.change && `방금 ${game.change.text} (${clock.format(game.change.at)})`}
          </p>

          <div className="sticky bottom-0 mt-1 bg-white pb-[max(0.4rem,env(safe-area-inset-bottom))]">
            <button onClick={() => void act({ type: 'finish' })} disabled={game.landing === null || sending} className={`w-full px-4 py-3 text-lg ${markButton} disabled:bg-sky disabled:opacity-100`}>
              {game.landing === null ? '착지한 자리를 골라 주세요' : '점수 확정하고 다음 게임'}
            </button>
          </div>
        </div>
      </div>

      <div className="space-y-4">
        {status === 'live' && <CameraVerdict chosen={game.landing} chosenBy={game.landingBy} onPick={pick} onAuto={() => void act({ type: 'auto' })} />}
        <CameraStage />
        <Recent results={game.recent} />
        {children}
      </div>
    </div>
  );
}
