'use client';

import Link from 'next/link';
import { useQueue } from '@/components/admin/admin-live';
import { ConfirmButton } from '@/components/live/confirm-button';
import { Countdown } from '@/components/live/countdown';
import { LinkNotice } from '@/components/live/link-notice';
import { turnLooks } from './queue-desk';

const says = { called: '부르고 있어요', playing: '게임 중이에요', scoring: '시간이 끝났어요. 점수를 확정해 주세요.' };

export function TurnStrip() {
  const { queue, act, link, message, busy } = useQueue();
  const { turn, waiting, open, paused } = queue;

  return (
    <div className="sticky top-0 z-10 -mx-4 mb-2 space-y-3 bg-sky px-4 py-2 sm:-mx-8 sm:px-8">
      <div className={`flex min-h-18 flex-wrap items-center gap-x-5 gap-y-2 px-5 py-2.5 ${turn ? turnLooks[turn.status] : 'rounded-xl bg-white'}`}>
        {turn && turn.status !== 'scoring' && (
          <Countdown deadline={turn.deadline} goAt={turn.goAt} now={queue.now} className="min-w-[2.3em] text-5xl" />
        )}
        <p className="leading-snug" aria-live="polite">
          {turn ? (
            <>
              <strong className="text-xl font-extrabold">{turn.name}</strong> {turn.number}
              <br />
              {says[turn.status]}
            </>
          ) : (
            paused && waiting.length ? '게임을 멈춰 두었어요. 지금 매기는 점수는 연습으로 남아요.' : '줄 선 사람이 없어요. 지금 매기는 점수는 연습으로 남아요.'
          )}
        </p>
        {turn?.status === 'called' && (
          <button onClick={() => void act({ type: 'start', id: turn.id })} disabled={busy} className="rounded-lg bg-ink px-5 py-2 font-bold text-white hover:bg-pad-deep disabled:opacity-60">
            대신 시작
          </button>
        )}
        {turn?.status === 'playing' && (
          <div>
            <ConfirmButton
              label="지금 끝내기" question="남은 시간을 버리고 끝낼까요?" yes="끝내기" no="계속하기" disabled={busy} onConfirm={() => void act({ type: 'end', id: turn.id })}
              className="rounded-lg border border-white/70 px-4 py-2 font-semibold hover:bg-white hover:text-ink disabled:opacity-60"
            />
          </div>
        )}
        <Link href="/admin/queue" className="ml-auto font-semibold underline underline-offset-4">
          대기 {waiting.length}명, 접수 {open ? '열림' : '닫힘'}{paused && ', 멈춤'}
        </Link>
      </div>
      <LinkNotice link={link === 'loggedOut' ? 'on' : link} message={message} off="연결이 끊겨서 지금 차례가 다를 수 있어요." />
    </div>
  );
}
