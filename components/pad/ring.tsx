// 윗변 가운데에서 시작해 한 바퀴 도는 팔각형
const path = 'M100 7H138.5L193 61.5V138.5L138.5 193H61.5L7 138.5V61.5L61.5 7Z';

// 착지판 테두리가 남은 시간만큼 남는다. left는 0에서 1.
export function TimeRing({ left, color, track, className }: { left: number; color: string; track: string; className?: string }) {
  return (
    <svg viewBox="0 0 200 200" className={className} aria-hidden="true" fill="none" strokeWidth="13" strokeLinejoin="round">
      <path d={path} stroke={track} />
      <path d={path} stroke={color} pathLength={1} strokeDasharray="1" strokeDashoffset={-(1 - Math.min(1, Math.max(0, left)))} />
    </svg>
  );
}
