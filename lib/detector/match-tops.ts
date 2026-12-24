import type { RawBox } from './decode';

function holds(drone: RawBox, top: RawBox) {
  const x = (top.x1 + top.x2) / 2;
  const y = (top.y1 + top.y2) / 2;
  return x >= drone.x1 && x <= drone.x2 && y >= drone.y1 && y <= drone.y2;
}

// 드론마다 그 안에서 가장 확실한 덮개 하나만 남긴다. 드론 밖의 흰 물건은 버린다.
export function matchTops(drones: RawBox[], tops: RawBox[]) {
  const left = [...tops].sort((a, b) => b.score - a.score);
  return drones.map((drone) => {
    const index = left.findIndex((top) => holds(drone, top));
    return { drone, top: index < 0 ? null : left.splice(index, 1)[0] };
  });
}
