import type { CSSProperties } from 'react';
import type { LandingPoints } from '@/lib/board/types';
import { zoneColors } from './zones';

export function ZoneBadge({ points, className = 'size-10 text-2xl' }: { points: LandingPoints; className?: string }) {
  return (
    <span className={`swatch inline-flex shrink-0 items-center justify-center font-display leading-none text-ink ${className}`} style={{ '--swatch': zoneColors[points] } as CSSProperties}>
      {points}
    </span>
  );
}
