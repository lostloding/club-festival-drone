import type { Board, Point } from './types';

// 실제 착지판에서 잰 각 줄의 크기(가장 바깥 줄 = 1)
const RING_SIZES = [0.13, 0.36, 0.68, 1];
const SIZE_TOLERANCE = 0.3;

type Ring = { hull: Point[]; size: number; x: number; y: number };

function darkMask(gray: Uint8Array, width: number, height: number) {
  const stride = width + 1;
  const sums = new Float64Array(stride * (height + 1));
  for (let y = 0; y < height; y++) {
    let row = 0;
    for (let x = 0; x < width; x++) {
      row += gray[y * width + x];
      sums[(y + 1) * stride + x + 1] = sums[y * stride + x + 1] + row;
    }
  }
  // 그림자나 조명 얼룩이 있어도 되게, 주변 평균보다 많이 어두운 점만 테이프로 본다.
  const reach = Math.round(Math.max(width, height) / 14);
  const mask = new Uint8Array(width * height);
  for (let y = 0; y < height; y++) {
    const top = Math.max(0, y - reach);
    const bottom = Math.min(height, y + reach + 1);
    for (let x = 0; x < width; x++) {
      const left = Math.max(0, x - reach);
      const right = Math.min(width, x + reach + 1);
      const sum = sums[bottom * stride + right] - sums[top * stride + right] - sums[bottom * stride + left] + sums[top * stride + left];
      if (gray[y * width + x] * (bottom - top) * (right - left) < sum * 0.62) mask[y * width + x] = 1;
    }
  }
  return mask;
}

function spread(mask: Uint8Array, width: number, height: number, from: number, to: number, value: 0 | 1) {
  let source = mask;
  for (const step of [1, width]) {
    const result = source.slice();
    for (let y = 0; y < height; y++) {
      for (let x = 0; x < width; x++) {
        const at = y * width + x;
        if (source[at] !== value) continue;
        const [position, length] = step === 1 ? [x, width] : [y, height];
        for (let d = from; d <= to; d++) {
          if (position + d >= 0 && position + d < length) result[at + d * step] = value;
        }
      }
    }
    source = result;
  }
  return source;
}

// 책상 이음새처럼 가는 선이 테이프 네 줄을 서로 잇고 있어서, 가는 선을 먼저 지운다.
function removeThinLines(mask: Uint8Array, width: number, height: number, thickness: number) {
  const before = Math.floor(thickness / 2);
  const after = thickness - 1 - before;
  return spread(spread(mask, width, height, -before, after, 0), width, height, -after, before, 1);
}

function convexHull(points: Point[]) {
  const turn = (o: Point, a: Point, b: Point) => (a.x - o.x) * (b.y - o.y) - (a.y - o.y) * (b.x - o.x);
  const half = (list: Point[]) => {
    const line: Point[] = [];
    for (const point of list) {
      while (line.length > 1 && turn(line[line.length - 2], line[line.length - 1], point) <= 0) line.pop();
      line.push(point);
    }
    return line.slice(0, -1);
  };
  const sorted = [...points].sort((a, b) => a.x - b.x || a.y - b.y);
  return [...half(sorted), ...half(sorted.reverse())];
}

function area(polygon: Point[]) {
  let twice = 0;
  polygon.forEach((a, i) => {
    const b = polygon[(i + 1) % polygon.length];
    twice += a.x * b.y - a.y * b.x;
  });
  return Math.abs(twice) / 2;
}

function findRings(mask: Uint8Array, width: number, height: number) {
  const labels = new Int32Array(width * height);
  const stack = new Int32Array(width * height * 2);
  const smallest = Math.max(width, height) * 0.025;
  const rings: Ring[] = [];
  let label = 0;

  for (let start = 0; start < mask.length; start++) {
    if (!mask[start] || labels[start]) continue;
    label += 1;
    labels[start] = label;
    let depth = 0;
    let count = 0;
    let left = width, right = 0, top = height, bottom = 0;
    stack[depth++] = start;
    while (depth) {
      const at = stack[--depth];
      const x = at % width;
      const y = (at - x) / width;
      count += 1;
      if (x < left) left = x;
      if (x > right) right = x;
      if (y < top) top = y;
      if (y > bottom) bottom = y;
      for (let dy = -1; dy <= 1; dy++) {
        for (let dx = -1; dx <= 1; dx++) {
          const next = at + dy * width + dx;
          if (x + dx < 0 || x + dx >= width || y + dy < 0 || y + dy >= height || !mask[next] || labels[next]) continue;
          labels[next] = label;
          stack[depth++] = next;
        }
      }
    }
    const w = right - left + 1;
    const h = bottom - top + 1;
    if (w < smallest || h < smallest) continue;

    // 바깥에서 물을 부어 닿지 않는 곳까지가 고리 안쪽이다.
    const outside = new Uint8Array((w + 2) * (h + 2));
    outside[0] = 1;
    let wet = 1;
    depth = 0;
    stack[depth++] = 0;
    while (depth) {
      const at = stack[--depth];
      const x = at % (w + 2);
      const y = (at - x) / (w + 2);
      for (const [nx, ny] of [[x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]]) {
        if (nx < 0 || ny < 0 || nx > w + 1 || ny > h + 1) continue;
        const next = ny * (w + 2) + nx;
        if (outside[next]) continue;
        const inside = nx > 0 && ny > 0 && nx <= w && ny <= h;
        if (inside && labels[(ny + top - 1) * width + nx + left - 1] === label) continue;
        outside[next] = 1;
        wet += 1;
        stack[depth++] = next;
      }
    }
    const filled = (w + 2) * (h + 2) - wet;
    if (filled - count < filled * 0.2) continue;

    const edge: Point[] = [];
    for (let y = 1; y <= h; y++) {
      let first = -1;
      let last = -1;
      for (let x = 1; x <= w; x++) {
        if (outside[y * (w + 2) + x]) continue;
        if (first < 0) first = x;
        last = x;
      }
      if (first < 0) continue;
      edge.push({ x: left + first - 1, y: top + y - 1 }, { x: left + last, y: top + y - 1 });
      edge.push({ x: left + first - 1, y: top + y }, { x: left + last, y: top + y });
    }
    const hull = convexHull(edge);
    // 드론이나 손이 걸친 줄은 모양이 울퉁불퉁해서 여기서 빠진다.
    // 작은 줄은 점이 몇 개 안 되어 원래 조금 거칠다.
    if (filled < area(hull) * (filled < 40 * 40 ? 0.9 : 0.94)) continue;
    rings.push({ hull, size: Math.sqrt(filled), x: (left + right) / 2, y: (top + bottom) / 2 });
  }
  return rings;
}

function pickBoard(rings: Ring[]) {
  let best: { rings: Ring[]; error: number } | null = null;
  for (const outer of rings) {
    const chosen: Ring[] = [];
    let error = 0;
    for (const expected of RING_SIZES) {
      const matches = rings
        .filter((ring) => Math.hypot(ring.x - outer.x, ring.y - outer.y) < outer.size * 0.12)
        .map((ring) => ({ ring, off: Math.abs(ring.size / outer.size / expected - 1) }))
        .sort((a, b) => a.off - b.off);
      if (!matches.length || matches[0].off > SIZE_TOLERANCE) break;
      chosen.push(matches[0].ring);
      error += matches[0].off;
    }
    if (chosen.length === RING_SIZES.length && (!best || error < best.error)) best = { rings: chosen, error };
  }
  return best?.rings ?? null;
}

export function findBoard(gray: Uint8Array, width: number, height: number): Board | null {
  const dark = darkMask(gray, width, height);
  const rings: Ring[] = [];
  // 가까운 테이프는 굵고 먼 테이프는 가늘게 보여서, 지우는 굵기를 바꿔 가며 찾은 줄을 모은다.
  for (const thickness of [3, 5, 2, 7]) {
    rings.push(...findRings(removeThinLines(dark, width, height, thickness), width, height));
    const board = pickBoard(rings);
    if (board) return board.map(({ hull }) => hull.map(({ x, y }) => ({ x: x / width, y: y / height })));
  }
  return null;
}
