'use client';

import Link from 'next/link';
import { Countdown } from '@/components/live/countdown';
import { LinkNotice } from '@/components/live/link-notice';
import { useQueue, type QueueView } from './use-queue';

export function TurnStrip({ initial }: { initial: QueueView }) {
  const { queue, act, link, message, busy } = useQueue(initial);
  const { turn, waiting, open } = queue;
  const called = turn?.status === 'called';

  return (
    <div className="mb-6 space-y-3">
      <div className={`flex flex-wrap items-center gap-x-5 gap-y-2 rounded-xl px-5 py-3 ${called ? 'bg-mark' : 'bg-white'}`}>
        <p className="text-lg" aria-live="polite">
          {turn ? (
            <>
              <strong className="text-xl font-extrabold">{turn.name}</strong>
              {called ? '님을 부르고 있어요.' : '님이 게임 중이에요.'} <span>{turn.number}</span>
            </>
          ) : (
            '줄 선 사람이 없어요. 지금 매기는 점수는 연습으로 남아요.'
          )}
        </p>
        {called && (
          <>
            <Countdown deadline={turn.deadline} now={queue.now} className="text-2xl font-extrabold" />
            <button onClick={() => void act({ type: 'start', id: turn.id })} disabled={busy} className="rounded-lg bg-ink px-4 py-2 font-bold text-white hover:bg-pad-deep disabled:opacity-60">
              대신 시작
            </button>
          </>
        )}
        <Link href="/admin/queue" className="ml-auto font-semibold underline underline-offset-4">
          대기 {waiting.length}명, 접수 {open ? '열림' : '닫힘'}
        </Link>
      </div>
      <LinkNotice link={link === 'loggedOut' ? 'on' : link} message={message} off="연결이 끊겨서 지금 차례가 다를 수 있어요." />
    </div>
  );
}
