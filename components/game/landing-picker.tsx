import { zonePoints, type LandingPoints } from '@/lib/board/types';

const octagon = '[clip-path:polygon(29.3%_0,70.7%_0,100%_29.3%,100%_70.7%,70.7%_100%,29.3%_100%,0_70.7%,0_29.3%)]';

type Props = { value: LandingPoints | null; onPick: (points: LandingPoints) => void };

export function LandingPicker({ value, onPick }: Props) {
  return (
    <div role="group" aria-label="착지 점수" className="space-y-3">
      <div className="relative mx-auto aspect-square w-full max-w-80 lg:max-w-64">
        {[...zonePoints].reverse().map((points, index) => (
          <button
            key={points}
            aria-label={`착지 ${points}점`}
            aria-pressed={value === points}
            onClick={() => onPick(points)}
            style={{ inset: `${index * 12.5}%` }}
            className={`group absolute touch-manipulation bg-ink outline-none ${octagon}`}
          >
            <span
              className={`absolute inset-1.5 ${octagon} ${value === points ? 'bg-mark' : 'bg-white group-hover:bg-haze group-active:bg-line'}`}
            />
            <span
              className={`absolute inset-x-0 mx-auto w-9 rounded-md text-lg leading-7 font-extrabold group-focus-visible:bg-pad group-focus-visible:text-white ${points === 10 ? 'top-1/2 -translate-y-1/2' : 'top-2 lg:top-1.5'}`}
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
        className={`mx-auto block w-full max-w-80 lg:max-w-64 touch-manipulation rounded-lg border-2 border-ink px-4 py-2.5 font-bold ${value === 0 ? 'bg-mark' : 'hover:bg-haze active:bg-line'}`}
      >
        판 밖 0점
      </button>
    </div>
  );
}
