import type { CSSProperties } from 'react';
import type { LandingPoints } from '@/lib/board/types';
import { zoneColors } from './zones';

// 실제 착지판과 BRC-105를 찍은 사진에서 오려 냈다.
export function Drone({ className = '', style }: { className?: string; style?: CSSProperties }) {
  return <img src="/art/drone.webp" alt="" width={460} height={453} className={`paper-shadow h-auto ${className}`} style={style} />;
}

// 사진 속 테이프의 꼭짓점. 760x760으로 본 자리, 가운데부터.
const tape: Record<10 | 8 | 6 | 4, string> = {
  10: '347,344 380,345 394,373 381,405 349,404 333,374',
  8: '308,288 417,289 473,326 477,435 425,473 318,467 271,418 270,318',
  6: '273,195 448,198 573,306 581,470 435,580 310,579 184,453 180,291',
  4: '232,89 540,97 662,215 672,543 537,662 230,669 87,535 87,225',
};
const inside = { 10: null, 8: tape[10], 6: tape[8], 4: tape[6] };
const spots: Record<LandingPoints, [number, number]> = { 10: [48, 49], 8: [58, 41], 6: [70, 35], 4: [83, 30], 0: [96, 8] };

export function LandedBoard({ landing, className = '' }: { landing: LandingPoints; className?: string }) {
  const [left, top] = spots[landing];
  return (
    <div className={`relative ${className}`} aria-hidden="true">
      <img src="/art/board.webp" alt="" width={860} height={858} className="paper-shadow h-auto w-full" />
      {landing > 0 && (
        // 오려 낸 사진은 760 그림에서 가장자리 20씩이 빠져 있다.
        <svg viewBox="20 20 720 720" className="absolute inset-0 size-full mix-blend-multiply">
          <path
            fill={zoneColors[landing]} fillRule="evenodd"
            d={[tape[landing as 4], inside[landing as 4]].filter(Boolean).map((points) => `M${points}Z`).join('')}
          />
        </svg>
      )}
      <Drone className="land absolute w-[31%] -translate-1/2" style={{ left: `${left}%`, top: `${top}%` }} />
    </div>
  );
}
