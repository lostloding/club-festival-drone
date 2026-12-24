import { zoneColors } from '@/components/pad/zones';
import type { LandingPoints } from '@/lib/board/types';
import { plain, signed, total } from '@/lib/game/game';

type Props = { landing: LandingPoints | null; obstacle: number; big?: boolean };

export function ScoreBoard({ landing, obstacle, big = false }: Props) {
  const part = 'flex items-center justify-between rounded-2xl px-5 py-3';
  return (
    <>
      <p className="text-center font-display" aria-live="polite">
        <span className={`leading-none ${big ? 'text-[9rem]' : 'text-7xl'}`}>{plain(total({ landing, obstacle }))}</span>
        <span className="ml-1 text-3xl">점</span>
      </p>
      <dl className={`grid grid-cols-2 gap-3 ${big ? 'mt-6' : 'mt-3'}`}>
        <div className={part} style={landing === null ? { background: 'rgb(255 255 255 / 0.12)' } : { background: zoneColors[landing], color: '#12173f' }}>
          <dt className="font-semibold">착지</dt>
          <dd key={landing} className="pop font-display text-4xl leading-none">{landing ?? '-'}</dd>
        </div>
        <div className={part} style={{ background: 'rgb(255 255 255 / 0.12)' }}>
          <dt className="font-semibold">장애물</dt>
          <dd key={obstacle} className="pop font-display text-4xl leading-none">{signed(obstacle)}</dd>
        </div>
      </dl>
    </>
  );
}
