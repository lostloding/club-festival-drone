'use client';

import type { CSSProperties, ReactNode } from 'react';
import { useLive } from '@/components/live/use-live';
import { Screen } from '@/components/player/screen';
import { plain } from '@/lib/game/game';
import type { BoardRow, BoardView } from '@/lib/people/board';
import { useBoardAwake } from './use-board-awake';

const paints: Record<number, string> = { 1: '#ffd257', 2: '#86c1f4', 3: '#ff9473' };

function Row({ row: { rank, number, name, value, mine }, apart }: { row: BoardRow; apart: boolean }) {
  const paint = paints[rank];
  return (
    <li
      style={{ '--swatch': paint } as CSSProperties}
      className={`flex items-center gap-3 px-3 py-1.5 sm:gap-5 lg:py-[0.7vh] ${paint ? 'swatch' : 'border-b border-line'} ${apart ? 'mt-4 border-t-2 border-dashed border-t-ink/40 pt-3' : ''} ${mine && !paint ? 'bg-mark/35' : ''}`}
    >
      <span className="w-[1.6em] shrink-0 text-center font-display text-4xl leading-none lg:text-[min(5.4vh,3.2rem)]">{rank}</span>
      <span className="min-w-0 flex-1 text-lg leading-tight font-bold lg:text-[min(3.4vh,1.9rem)]">
        {name}{mine && <span className="ml-2 rounded-md bg-ink px-2 py-0.5 align-middle text-sm text-white">나</span>}
        <span className="ml-3 font-medium tabular-nums">{number}</span>
      </span>
      <span className="shrink-0 font-display text-4xl leading-none lg:text-[min(5.4vh,3.2rem)]">{plain(value)}<span className="ml-0.5 text-[0.55em]">점</span></span>
    </li>
  );
}

const says = { best: '가장 높은 점수로 정해요', last: '마지막 점수로 정해요', sum: '모두 더한 점수로 정해요' };

export function RankingBoard({ initial, children }: { initial: BoardView; children: ReactNode }) {
  const { view: { open, rows, people, by }, link } = useLive('/api/ranking', initial);
  useBoardAwake();
  return (
    <Screen scene="fire" wide>
      <div className="grid flex-1 content-start gap-y-7 lg:grid-cols-[minmax(0,20rem)_minmax(0,1fr)] lg:content-center lg:gap-x-14">
        <div className="flex flex-col">
          <h1 className="crayon -ml-1 font-display text-[min(24vw,8rem)] leading-none">순위표</h1>
          <p className="over-art mt-2 text-lg font-bold" aria-live="polite">
            {open && people > 0 ? `지금까지 ${people}명, ${says[by]}.` : '드론 착지 게임'}
          </p>
          {link === 'off' && <p role="alert" className="mt-3 rounded-md bg-stop px-4 py-2 font-semibold">연결이 끊겼어요. 다시 연결하고 있어요.</p>}
          <div className="mt-auto hidden pt-10 lg:block">{children}</div>
        </div>
        <div className="sheet taped self-start px-3 pt-7 pb-4 sm:px-6">
          {rows.length ? (
            <ol className="space-y-1">
              {rows.map((row, index) => <Row key={`${row.number}/${row.name}`} row={row} apart={index > 0 && row.rank > rows[index - 1].rank + 1 && row.mine} />)}
            </ol>
          ) : (
            <div className="px-3 py-10 text-center">
              <p className="font-display text-5xl leading-tight">{open ? '1등 자리가 비어 있어요' : '순위는 아직 비밀이에요'}</p>
              <p className="mt-2 text-lg">{open ? '첫 점수가 나오면 여기에 이름이 올라가요.' : '운영진이 공개하면 이 화면에 바로 나와요.'}</p>
            </div>
          )}
        </div>
      </div>
    </Screen>
  );
}
