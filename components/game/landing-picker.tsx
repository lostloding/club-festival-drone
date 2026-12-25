import { zoneColors } from '@/components/scene/zones';
import { zonePoints, type LandingPoints } from '@/lib/board/types';

type Props = { value: LandingPoints | null; onPick: (points: LandingPoints) => void };

export function LandingPicker({ value, onPick }: Props) {
  // 하나를 고르면 나머지는 옅어진다.
  const paint = (points: LandingPoints) => (value === null || value === points ? zoneColors[points] : `color-mix(in srgb, ${zoneColors[points]} 24%, white)`);
  return (
    <div role="group" aria-label="착지 점수" className="space-y-2.5">
      <div className="relative aspect-square w-full [container-type:inline-size]">
        {[...zonePoints].reverse().map((points, index) => (
          <button
            key={points}
            aria-label={`착지 ${points}점`}
            aria-pressed={value === points}
            onClick={() => onPick(points)}
            style={{ inset: `${index * 12.5}%` }}
            className="group octagon absolute touch-manipulation bg-[#17181d] outline-none"
          >
            <span className="octagon absolute inset-[5px] group-hover:brightness-105 group-active:brightness-90" style={{ background: paint(points) }} />
            <span
              className={`absolute inset-x-0 mx-auto w-10 rounded-full font-display leading-none group-focus-visible:bg-ink group-focus-visible:text-white ${points === 10 ? 'top-1/2 -translate-y-1/2 py-1 text-[16cqw]' : 'top-[5px] flex h-[calc(12.5cqw-5px)] items-center justify-center text-[10cqw]'}`}
            >
              {points}
            </span>
          </button>
        ))}
      </div>
      <button
        aria-label="판 밖에 착지, 0점"
        aria-pressed={value === 0}
        onClick={() => onPick(0)}
        className={`block w-full touch-manipulation rounded-lg px-4 py-2 font-bold ${value === 0 ? 'bg-ink text-white' : 'bg-sky hover:bg-line active:bg-edge'}`}
      >
        판 밖 0점
      </button>
    </div>
  );
}
