import type { Detection } from '../detector/types';
import { zonePoints, type Board, type LandingPoints, type Point } from './types';

const STILL_MS = 1200;
const LOST_MS = 500;
const STILL_DISTANCE = 0.03;

function contains(polygon: Point[], { x, y }: Point) {
  let inside = false;
  polygon.forEach((a, i) => {
    const b = polygon[(i + 1) % polygon.length];
    if (a.y > y !== b.y > y && x < ((b.x - a.x) * (y - a.y)) / (b.y - a.y) + a.x) inside = !inside;
  });
  return inside;
}

export function pointsAt(board: Board, point: Point): LandingPoints {
  const zone = board.findIndex((ring) => contains(ring, point));
  return zone < 0 ? 0 : zonePoints[zone];
}

export function bounds(polygon: Point[]) {
  const xs = polygon.map(({ x }) => x);
  const ys = polygon.map(({ y }) => y);
  return { left: Math.min(...xs), right: Math.max(...xs), top: Math.min(...ys), bottom: Math.max(...ys) };
}

export function covers(board: Board, { x, y, width, height }: Detection) {
  const { left, right, top, bottom } = bounds(board[board.length - 1]);
  return x < right && x + width > left && y < bottom && y + height > top;
}

export function createLandingTracker() {
  let trail: (Point & { at: number })[] = [];
  // 드론 상자 안에서 덮개가 있던 자리(0~1)
  let spot: Point = { x: 0.5, y: 0.5 };

  return {
    reset() {
      trail = [];
    },
    // here는 지금 덮개가 있는 구역, landed는 한곳에 멈춰 있을 때만 그 구역의 점수
    update(detections: Detection[], board: Board, now: number) {
      if (trail.length && now - trail[trail.length - 1].at > LOST_MS) trail = [];
      const drone = [...detections].sort((a, b) => Number(!a.top) - Number(!b.top) || b.score - a.score)[0];
      // 덮개가 잠깐 안 보이면 드론 상자 안의 직전 자리로 이어 간다. 덮개를 한 번도 못 봤으면 판정하지 않는다.
      if (!drone || (!drone.top && !trail.length)) return { here: null, landed: null };
      if (drone.top) {
        spot = {
          x: (drone.top.x + drone.top.width / 2 - drone.x) / drone.width,
          y: (drone.top.y + drone.top.height / 2 - drone.y) / drone.height,
        };
      }
      const point = { x: drone.x + spot.x * drone.width, y: drone.y + spot.y * drone.height, at: now };
      trail.push(point);
      const enough = trail.findLastIndex(({ at }) => now - at >= STILL_MS);
      if (enough > 0) trail = trail.slice(enough);

      const here = pointsAt(board, point);
      const area = bounds(board[board.length - 1]);
      const moved = bounds(trail);
      const still =
        enough >= 0 &&
        moved.right - moved.left < (area.right - area.left) * STILL_DISTANCE &&
        moved.bottom - moved.top < (area.bottom - area.top) * STILL_DISTANCE;
      return { here, landed: still ? here : null };
    },
  };
}
