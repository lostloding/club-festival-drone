const corner = Math.PI / 8;
const octagon = (radius: number) =>
  Array.from({ length: 8 }, (_, index) => {
    const angle = corner + (index * Math.PI) / 4;
    return `${(200 + radius * Math.cos(angle)).toFixed(1)},${(200 + radius * Math.sin(angle)).toFixed(1)}`;
  }).join(' ');

const rings = [190, 142, 94, 46];
const distance = (ahead: number) => (ahead <= 0 ? 0 : ahead === 1 ? 66 : ahead <= 3 ? 112 : ahead <= 6 ? 158 : 196);

// 축제에서 쓰는 팔각형 착지판. 앞사람이 줄수록 드론이 가운데로 들어온다.
export function LandingPad({ ahead, className }: { ahead: number; className?: string }) {
  const away = distance(ahead);
  return (
    <svg viewBox="-20 -20 440 440" className={className} aria-hidden="true">
      {rings.map((radius, index) => (
        <polygon key={radius} points={octagon(radius)} fill={index % 2 ? '#1b4fc4' : '#143c98'} stroke="#fff" strokeWidth="9" />
      ))}
      <polygon points={octagon(40)} fill="#ffc931" />
      <g
        className="transition-transform duration-1000 ease-out motion-reduce:transition-none"
        style={{ transform: `translate(${200 + away * 0.8}px, ${200 - away * 0.6}px)` }}
      >
        <circle r="37" fill={away ? '#ffc931' : 'none'} />
        <g stroke="#13233d" strokeWidth="8" strokeLinecap="round" fill="none">
          <path d="M-15 -15l30 30M15 -15l-30 30" />
          {[[-20, -20], [20, -20], [-20, 20], [20, 20]].map(([x, y]) => (
            <circle key={`${x}${y}`} cx={x} cy={y} r="9" fill="#fff" />
          ))}
        </g>
      </g>
    </svg>
  );
}
