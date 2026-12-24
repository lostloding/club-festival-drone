export type RawBox = { x1: number; y1: number; x2: number; y2: number; score: number; classId: number };

const OVERLAP_LIMIT = 0.45;
const MAX_BOXES = 50;

function overlap(a: RawBox, b: RawBox) {
  const width = Math.min(a.x2, b.x2) - Math.max(a.x1, b.x1);
  const height = Math.min(a.y2, b.y2) - Math.max(a.y1, b.y1);
  if (width <= 0 || height <= 0) return 0;
  const shared = width * height;
  return shared / ((a.x2 - a.x1) * (a.y2 - a.y1) + (b.x2 - b.x1) * (b.y2 - b.y1) - shared);
}

function removeOverlaps(boxes: RawBox[]) {
  const kept: RawBox[] = [];
  for (const box of boxes.sort((a, b) => b.score - a.score)) {
    if (kept.length === MAX_BOXES) break;
    if (!kept.some((other) => other.classId === box.classId && overlap(other, box) > OVERLAP_LIMIT)) kept.push(box);
  }
  return kept;
}

export function decode(data: Float32Array, dims: readonly number[], confidence: number): RawBox[] {
  if (dims.length !== 3) throw new Error(`unsupported output [${dims}]`);
  const [, rows, columns] = dims;
  const boxes: RawBox[] = [];

  // 겹침 제거까지 끝난 모델: [1, 개수, (x1, y1, x2, y2, 점수, 종류)]
  if (columns === 6) {
    for (let i = 0; i < rows; i++) {
      const [x1, y1, x2, y2, score, classId] = data.subarray(i * 6, i * 6 + 6);
      if (score >= confidence) boxes.push({ x1, y1, x2, y2, score, classId });
    }
    return boxes.slice(0, MAX_BOXES);
  }

  // YOLOv8, YOLO11 기본 출력: [1, 4 + 종류 수, 후보 수], 앞의 4줄은 중심 좌표와 크기
  for (let i = 0; i < columns; i++) {
    let score = 0;
    let classId = 0;
    for (let c = 4; c < rows; c++) {
      const value = data[c * columns + i];
      if (value > score) {
        score = value;
        classId = c - 4;
      }
    }
    if (score < confidence) continue;
    const cx = data[i];
    const cy = data[columns + i];
    const halfWidth = data[2 * columns + i] / 2;
    const halfHeight = data[3 * columns + i] / 2;
    boxes.push({ x1: cx - halfWidth, y1: cy - halfHeight, x2: cx + halfWidth, y2: cy + halfHeight, score, classId });
  }
  return removeOverlaps(boxes);
}
