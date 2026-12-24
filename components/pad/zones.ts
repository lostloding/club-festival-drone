import type { LandingPoints } from '@/lib/board/types';

// 점수마다 정한 색. 착지판, 심판 화면, 카메라 화면, 결과 화면이 모두 같은 색을 쓴다. 위에 얹는 글자는 ink.
export const zoneColors: Record<LandingPoints, string> = { 10: '#ffd02e', 8: '#ff8062', 6: '#3ddcb4', 4: '#8fb4ff', 0: '#dbe1fb' };

// 200을 가운데로 하는 400x400 그림에서 네 줄의 반지름. 바깥부터.
export const rings: [LandingPoints, number][] = [[4, 192], [6, 144], [8, 96], [10, 48]];

export function octagon(radius: number) {
  return Array.from({ length: 8 }, (_, index) => {
    const angle = Math.PI / 8 + (index * Math.PI) / 4;
    return `${(200 + radius * Math.cos(angle)).toFixed(1)},${(200 + radius * Math.sin(angle)).toFixed(1)}`;
  }).join(' ');
}
