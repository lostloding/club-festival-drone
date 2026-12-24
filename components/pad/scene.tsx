import type { CSSProperties } from 'react';
import type { LandingPoints } from '@/lib/board/types';
import { octagon, rings, zoneColors } from './zones';

const PLATE = '#23273c';
const loop = 'M8-12C5-30 12-46 28-46C46-46 49-31 45-18C42-8 37-6 37 0C37 6 42 8 45 18C49 31 46 46 28 46C12 46 5 30 8 12';

// 실제로 쓰는 BRC-105: 회색 가드, 흰색 타원 덮개, 앞쪽 두 개만 빨간 프로펠러
function Guards({ color }: { color: string }) {
  return (
    <svg viewBox="-50 -50 100 100" width="100%" height="100%" fill="none" stroke={color} strokeWidth="6" strokeLinecap="round" strokeLinejoin="round">
      <path d={loop} />
      <path d={loop} transform="scale(-1 1)" />
      <path d="M-27-27 27 27M27-27-27 27" />
    </svg>
  );
}

function Prop({ front }: { front: boolean }) {
  const color = front ? '#f4402f' : '#4b516e';
  return (
    <svg viewBox="-16 -16 32 32">
      <circle r="15.5" fill={color} opacity="0.28" />
      <path d="M0 0C5-5 10-5 15-1C11 2 5 3 0 0C-5 5-10 5-15 1C-11-2-5-3 0 0Z" fill={color} />
      <circle r="3" fill="#12173f" />
    </svg>
  );
}

const lift = (height: number) => ({ transform: `translateZ(${height}cqw)` });

function Drone({ flying }: { flying: boolean }) {
  return (
    <div className={`scene-drone ${flying ? 'scene-flying' : ''}`}>
      <div className="inset-0" style={lift(0)}><Guards color="#0b0e26" /></div>
      <div className="inset-0" style={lift(1.1)}><Guards color="#171a30" /></div>
      <div className="inset-0" style={lift(2.2)}><Guards color="#3a4060" /></div>
      {[[23, 23], [77, 23], [23, 77], [77, 77]].map(([left, top]) => (
        <div key={`${left}${top}`} className="scene-prop" style={{ left: `${left}%`, top: `${top}%`, ...lift(3.2) }}><Prop front={top < 50} /></div>
      ))}
      <svg viewBox="-50 -50 100 100" className="inset-0 size-full" style={lift(3.4)}><rect x="-14" y="-19" width="28" height="38" rx="11" fill="#171a30" /></svg>
      <svg viewBox="-50 -50 100 100" className="inset-0 size-full" style={lift(4.6)}>
        <rect x="-13" y="-18" width="26" height="36" rx="11" fill="#3a4060" />
        <ellipse rx="9.5" ry="13" fill="#fff" />
        <ellipse cx="-2.5" cy="-4" rx="4" ry="6" fill="#dfe5fb" />
      </svg>
    </div>
  );
}

// 판 가운데를 0, 판 끝을 1로 본 자리. 숫자가 적힌 앞쪽을 가리지 않게 오른쪽 뒤로 두고, 판 밖은 화면에 다 들어오는 모서리 바깥에 둔다.
const spots: Record<LandingPoints, [number, number]> = { 10: [0, 0], 8: [0.31, -0.15], 6: [0.52, -0.25], 4: [0.72, -0.35], 0: [0.74, -0.7] };

type Props = {
  // 착지한 자리. 없으면 떠 있다.
  landed?: LandingPoints;
  // 앞에 남은 사람. 줄어들수록 드론이 가운데로 내려온다.
  ahead?: number;
  className?: string;
};

export function PadScene({ landed, ahead = 0, className = '' }: Props) {
  const zone: LandingPoints = landed ?? (ahead <= 0 ? 10 : ahead === 1 ? 8 : ahead <= 3 ? 6 : ahead <= 6 ? 4 : 0);
  const [x, y] = spots[zone];
  const height = landed !== undefined ? 1.5 : zone ? 15 : 8;
  return (
    <div className={`scene ${className}`} aria-hidden="true">
      <div className="scene-stage">
        <div className="scene-floor" style={{ '--x': x, '--y': y, '--z': height } as CSSProperties}>
          <svg viewBox="0 0 400 400" className="inset-0 size-full" style={lift(-2.2)}><polygon points={octagon(199)} fill={PLATE} /></svg>
          <svg viewBox="0 0 400 400" className="inset-0 size-full">
            <polygon points={octagon(199)} fill="#12173f" />
            {rings.map(([points, radius]) => (
              <g key={points}>
                <polygon points={octagon(radius)} fill={zoneColors[points]} stroke="#12173f" strokeWidth="9" />
                <text x="200" y={points === 10 ? 217 : 200 + radius * 0.924 - 11} textAnchor="middle" fontSize={points === 10 ? 46 : 38} className="font-display" fill="#12173f">{points}</text>
              </g>
            ))}
          </svg>
          <div className="scene-shadow" />
          <div className="scene-place"><Drone flying={landed === undefined} /></div>
        </div>
      </div>
    </div>
  );
}
