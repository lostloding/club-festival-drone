import { ZoneBadge } from '@/components/scene/zone-badge';
import type { LandingPoints } from '@/lib/board/types';
import { plain, signed, total } from '@/lib/game/game';

type Props = { landing: LandingPoints | null; obstacle: number };

export function ScoreBoard({ landing, obstacle }: Props) {
  return (
    <div className="flex items-center gap-4">
      <p className="mr-auto font-display leading-none whitespace-nowrap" aria-live="polite">
        <span className="text-8xl">{plain(total({ landing, obstacle }))}</span>
        <span className="ml-1 text-4xl">점</span>
      </p>
      <dl className="grid grid-cols-[auto_3rem] items-center gap-x-3 gap-y-1.5 text-right font-semibold">
        <dt>착지</dt>
        <dd key={`landing${landing}`} className="pop flex justify-center">
          {landing === null ? <span className="font-display text-3xl leading-10">-</span> : <ZoneBadge points={landing} className="size-10 text-3xl" />}
        </dd>
        <dt>장애물</dt>
        <dd key={`obstacle${obstacle}`} className="pop text-center font-display text-3xl leading-10">{signed(obstacle)}</dd>
      </dl>
    </div>
  );
}
