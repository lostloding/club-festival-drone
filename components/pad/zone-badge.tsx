import type { LandingPoints } from '@/lib/board/types';
import { zoneColors } from './zones';

export function ZoneBadge({ points, className = 'size-10 text-lg' }: { points: LandingPoints; className?: string }) {
  return (
    <span className={`octagon inline-flex shrink-0 items-center justify-center font-display leading-none text-ink ${className}`} style={{ background: zoneColors[points] }}>
      {points}
    </span>
  );
}
