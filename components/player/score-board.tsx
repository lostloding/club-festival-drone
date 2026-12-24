import { signed, plain, total } from '@/lib/game/game';

type Props = { landing: number | null; obstacle: number; big?: boolean };

export function ScoreBoard({ landing, obstacle, big = false }: Props) {
  const part = 'rounded-xl bg-pad-deep py-3';
  return (
    <>
      <p className="text-center font-extrabold" aria-live="polite">
        <span className={`leading-none tracking-tight tabular-nums ${big ? 'text-[8rem]' : 'text-7xl'}`}>{plain(total({ landing, obstacle }))}</span>
        <span className="text-2xl">점</span>
      </p>
      <dl className={`grid grid-cols-2 gap-3 text-center ${big ? 'mt-6' : 'mt-3'}`}>
        <div className={part}><dt>착지</dt><dd className="text-3xl font-extrabold tabular-nums">{landing ?? '-'}</dd></div>
        <div className={part}><dt>장애물</dt><dd className="text-3xl font-extrabold tabular-nums">{signed(obstacle)}</dd></div>
      </dl>
    </>
  );
}
