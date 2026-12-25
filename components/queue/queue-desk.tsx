'use client';

import { ArrowDown, ArrowUp } from 'lucide-react';
import Link from 'next/link';
import { useQueue } from '@/components/admin/admin-live';
import { ConfirmButton } from '@/components/live/confirm-button';
import { Countdown } from '@/components/live/countdown';
import { LinkNotice } from '@/components/live/link-notice';
import { inkButton, markButton, padButton, pageTitle, panel, plainButton } from '@/components/ui';
import type { Entry, Queue, QueueAction } from '@/lib/queue/queue';

const iconButton = 'flex size-10 touch-manipulation items-center justify-center rounded-lg bg-white ring-1 ring-edge ring-inset hover:bg-haze hover:ring-ink disabled:bg-transparent disabled:text-line disabled:ring-line';

type RowProps = { queue: Queue; busy: boolean; act: (action: QueueAction) => Promise<void> };

function NoShows({ count }: { count: number }) {
  return count ? <span className="rounded-md bg-stop px-2 py-0.5 text-sm font-semibold text-white">노쇼 {count}번</span> : null;
}

function NotifyButton({ entry, busy, act }: { entry: Entry; busy: boolean; act: RowProps['act'] }) {
  if (!entry.push) return null;
  return (
    <button aria-label={`${entry.name}님에게 알림 다시 보내기`} disabled={busy} onClick={() => void act({ type: 'notify', id: entry.id })} className={plainButton}>
      알림 다시 보내기
    </button>
  );
}

const PushState = ({ on }: { on?: boolean }) => <span className="text-base font-normal">{on ? '알림 켜짐' : '알림 꺼짐'}</span>;

export const turnLooks = {
  called: 'swatch [--grain:52rem] [--swatch:var(--color-mark)]', playing: 'swatch [--grain:52rem] on-dark text-white [--swatch:var(--color-ink)]', scoring: 'swatch [--grain:52rem] [--swatch:#ff9473]',
};
const turnTitles = { called: '부르는 중', playing: '게임 중', scoring: '점수 확정을 기다려요' };

function CurrentTurn({ queue, now, busy, act }: RowProps & { now: number }) {
  const { turn, waiting } = queue;
  if (!turn) return <p className="rounded-xl bg-white px-6 py-8 text-lg">{queue.paused ? '게임을 멈춰 두었어요. 다시 진행하면 맨 앞사람부터 불러요.' : '지금은 줄 선 사람이 없어요. 누가 줄을 서면 바로 불러요.'}</p>;
  const { id, name, number } = turn;
  const called = turn.status === 'called';
  return (
    <div className={`px-6 py-5 ${turnLooks[turn.status]}`}>
      <div className="flex flex-wrap items-center gap-x-6 gap-y-1">
        <div className="mr-auto">
          <p className="flex items-center gap-2 font-semibold">{turnTitles[turn.status]} <NoShows count={turn.noShows} /> <PushState on={turn.push} /></p>
          <p className="text-4xl leading-tight font-extrabold">{name} <span className="text-xl font-semibold">{number}</span></p>
        </div>
        {turn.status !== 'scoring' && <Countdown deadline={turn.deadline} goAt={turn.goAt} now={now} className="text-7xl" />}
      </div>
      <div className="mt-4 flex flex-wrap items-center gap-2 text-ink">
        {called ? (
          <>
            <button onClick={() => void act({ type: 'start', id })} disabled={busy} className={`mr-1 px-6 py-2 ${inkButton}`}>대신 시작</button>
            <button onClick={() => void act({ type: 'skip', id })} disabled={busy || !waiting.length} className={plainButton}>건너뛰고 맨 뒤로</button>
            <NotifyButton entry={turn} busy={busy} act={act} />
          </>
        ) : (
          <>
            <Link href="/admin" className={`mr-1 px-6 py-2 ${turn.status === 'scoring' ? inkButton : markButton}`}>점수 매기기</Link>
            {turn.status === 'playing' && (
              <button onClick={() => void act({ type: 'end', id })} disabled={busy} className={plainButton}>지금 끝내기</button>
            )}
          </>
        )}
        <ConfirmButton
          label={called ? '줄에서 빼기' : '게임 취소'} yes={called ? '빼기' : '게임 취소'} disabled={busy} className={plainButton}
          question={called ? `${name}님을 줄에서 뺄까요?` : `${name}님의 게임을 점수 없이 끝내고 줄에서 뺄까요?`}
          onConfirm={() => void act({ type: 'remove', id })}
        />
      </div>
    </div>
  );
}

function WaitingList({ queue: { turn, waiting, paused }, busy, act }: RowProps) {
  if (!waiting.length) return <p className="mt-2">기다리는 사람이 없어요.</p>;
  const started = Boolean(turn && turn.status !== 'called');
  return (
    <ol className="mt-2 divide-y divide-line">
      {waiting.map((entry, index) => {
        const { id, name, number, noShows, push } = entry;
        return (
          <li key={id} className="flex flex-wrap items-center gap-x-4 gap-y-2 py-3">
            <span className="w-9 text-center font-display text-4xl leading-none">{index + 1}</span>
            <span className="mr-auto flex flex-wrap items-center gap-x-3 text-lg">
              <strong>{name}</strong> <span className="tabular-nums">{number}</span> <NoShows count={noShows} /> <PushState on={push} />
            </span>
            <div className="flex flex-wrap gap-2">
              <NotifyButton entry={entry} busy={busy} act={act} />
              <button aria-label={`${name} 한 칸 앞으로`} disabled={busy || index === 0} onClick={() => void act({ type: 'move', id, by: -1 })} className={iconButton}>
                <ArrowUp aria-hidden="true" className="size-5" />
              </button>
              <button aria-label={`${name} 한 칸 뒤로`} disabled={busy || index === waiting.length - 1} onClick={() => void act({ type: 'move', id, by: 1 })} className={iconButton}>
                <ArrowDown aria-hidden="true" className="size-5" />
              </button>
              <button
                aria-label={`${name} ${started ? '다음 차례로' : '지금 부르기'}`} disabled={busy || (started && index === 0) || (paused && !turn)}
                onClick={() => void act({ type: 'call', id })} className={plainButton}
              >
                {started ? '다음 차례로' : '지금 부르기'}
              </button>
              <ConfirmButton
                label="빼기" ariaLabel={`${name} 줄에서 빼기`} question={`${name}님을 줄에서 뺄까요?`} yes="빼기" disabled={busy} className={plainButton}
                onConfirm={() => void act({ type: 'remove', id })}
              />
            </div>
          </li>
        );
      })}
    </ol>
  );
}

export function QueueDesk() {
  const { queue, act, link, message, done, busy } = useQueue();
  return (
    <div className="mx-auto max-w-5xl space-y-4 pt-4">
      <div className="flex flex-wrap items-center gap-x-4 gap-y-3">
        <h1 className={`mr-auto ${pageTitle}`}>대기열</h1>
        <p className="font-semibold" aria-live="polite">{queue.open ? '접수를 받고 있어요' : '접수가 닫혀 있어요'}</p>
        <button onClick={() => void act({ type: 'pause', paused: !queue.paused })} disabled={busy} className={queue.paused ? `px-6 py-2.5 ${markButton}` : plainButton}>
          {queue.paused ? '게임 다시 진행' : '게임 잠시 멈춤'}
        </button>
        <button
          onClick={() => void act({ type: 'open', open: !queue.open })} disabled={busy}
          className={queue.open ? plainButton : `px-6 py-2.5 ${padButton}`}
        >
          {queue.open ? '접수 닫기' : '접수 열기'}
        </button>
      </div>
      <LinkNotice link={link} message={message} off="연결이 끊겨서 지금 순서가 아닐 수 있어요." />
      {done && <p role="status" className="rounded-lg bg-white px-4 py-3 font-semibold text-ok">{done}</p>}
      <CurrentTurn queue={queue} now={queue.now} busy={busy} act={act} />
      <section aria-labelledby="waiting" className={panel}>
        <h2 id="waiting" className="font-display text-3xl">기다리는 사람 {queue.waiting.length}명</h2>
        <WaitingList queue={queue} busy={busy} act={act} />
      </section>
    </div>
  );
}
