'use client';

import { ArrowDown, ArrowUp } from 'lucide-react';
import Link from 'next/link';
import { useQueue } from '@/components/admin/admin-live';
import { ConfirmButton } from '@/components/live/confirm-button';
import { Countdown } from '@/components/live/countdown';
import { LinkNotice } from '@/components/live/link-notice';
import type { Entry, Queue, QueueAction } from '@/lib/queue/queue';

const plainButton = 'touch-manipulation rounded-lg border border-ink bg-white px-4 py-2 font-semibold hover:bg-ink hover:text-white disabled:border-line disabled:bg-transparent disabled:text-muted';
const iconButton = 'touch-manipulation rounded-lg border border-ink bg-white p-2.5 hover:bg-ink hover:text-white disabled:border-line disabled:bg-transparent disabled:text-line';

type RowProps = { queue: Queue; busy: boolean; act: (action: QueueAction) => Promise<void> };

function NoShows({ count }: { count: number }) {
  return count ? <span className="rounded-md bg-stop px-2 text-sm font-semibold text-white">노쇼 {count}번</span> : null;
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

const turnTitles = { called: '부르는 중', playing: '게임 중', scoring: '점수 확정을 기다려요' };

function CurrentTurn({ queue, now, busy, act }: RowProps & { now: number }) {
  const { turn, waiting } = queue;
  if (!turn) return <p className="rounded-2xl bg-white px-6 py-8 text-lg">지금은 줄 선 사람이 없어요. 누가 줄을 서면 바로 불러요.</p>;
  const { id, name, number } = turn;
  const called = turn.status === 'called';
  return (
    <div className={`rounded-2xl px-6 py-5 ${called ? 'bg-mark' : 'bg-pad text-white'}`}>
      <div className="flex flex-wrap items-center gap-x-6 gap-y-1">
        <div className="mr-auto">
          <p className="flex items-center gap-2 font-semibold">{turnTitles[turn.status]} <NoShows count={turn.noShows} /> <PushState on={turn.push} /></p>
          <p className="text-3xl font-extrabold">{name} <span className="text-xl font-semibold">{number}</span></p>
        </div>
        {turn.status !== 'scoring' && <Countdown deadline={turn.deadline} goAt={turn.goAt} now={now} className="text-6xl font-extrabold tracking-tight" />}
      </div>
      <div className="mt-4 flex flex-wrap gap-2 text-ink">
        {called ? (
          <>
            <button onClick={() => void act({ type: 'start', id })} disabled={busy} className="rounded-lg bg-ink px-5 py-2 font-bold text-white hover:bg-pad-deep disabled:opacity-60">대신 시작</button>
            <button onClick={() => void act({ type: 'skip', id })} disabled={busy || !waiting.length} className={plainButton}>건너뛰고 맨 뒤로</button>
            <NotifyButton entry={turn} busy={busy} act={act} />
          </>
        ) : (
          <>
            <Link href="/admin" className="rounded-lg bg-mark px-5 py-2 font-bold hover:bg-white">점수 매기기</Link>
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

function WaitingList({ queue: { turn, waiting }, busy, act }: RowProps) {
  if (!waiting.length) return <p className="mt-3">기다리는 사람이 없어요.</p>;
  const started = Boolean(turn && turn.status !== 'called');
  return (
    <ol className="mt-3 divide-y divide-line border-y border-line">
      {waiting.map((entry, index) => {
        const { id, name, number, noShows, push } = entry;
        return (
          <li key={id} className="flex flex-wrap items-center gap-x-4 gap-y-2 py-3">
            <span className="w-8 text-2xl font-extrabold tabular-nums">{index + 1}</span>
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
                aria-label={`${name} ${started ? '다음 차례로' : '지금 부르기'}`} disabled={busy || (started && index === 0)}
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
    <div className="max-w-4xl space-y-6">
      <div className="flex flex-wrap items-center gap-x-4 gap-y-3">
        <h1 className="mr-auto text-3xl font-extrabold">대기열</h1>
        <p className="font-semibold" aria-live="polite">{queue.open ? '접수를 받고 있어요' : '접수가 닫혀 있어요'}</p>
        <button
          onClick={() => void act({ type: 'open', open: !queue.open })} disabled={busy}
          className={queue.open ? plainButton : 'rounded-lg bg-pad px-5 py-2.5 font-bold text-white hover:bg-pad-deep disabled:opacity-60'}
        >
          {queue.open ? '접수 닫기' : '접수 열기'}
        </button>
      </div>
      <LinkNotice link={link} message={message} off="연결이 끊겨서 지금 순서가 아닐 수 있어요." />
      {done && <p role="status" className="rounded-xl bg-white px-4 py-3 font-semibold text-ok">{done}</p>}
      <CurrentTurn queue={queue} now={queue.now} busy={busy} act={act} />
      <section aria-labelledby="waiting">
        <h2 id="waiting" className="text-xl font-bold">기다리는 사람 {queue.waiting.length}명</h2>
        <WaitingList queue={queue} busy={busy} act={act} />
      </section>
    </div>
  );
}
