import type { Board } from '../board/types';

// 영상 크기에 대한 비율(0~1)
export type Box = { x: number; y: number; width: number; height: number; score: number };

// top은 드론 윗면 가운데의 흰색 덮개. 이 점의 위치로 점수를 정한다.
export type Detection = Box & { top: Box | null };

// starter는 제품 사진과 실제 사진 몇 장으로 만든 첫 모델, drone은 축제 장소에서 찍어 학습한 모델
export type ModelKind = 'drone' | 'starter';
export type Backend = 'webgpu' | 'wasm';

export type ModelInfo = {
  kind: ModelKind;
  backend: Backend;
  // 변환할 때 입력 크기를 고정한 모델이면 그 크기, 바꿀 수 있으면 null
  fixedSize: number | null;
};

export type WorkerRequest =
  | { type: 'load'; origin: string }
  | { type: 'frame'; bitmap: ImageBitmap; inputWidth: number; inputHeight: number; confidence: number }
  | { type: 'board'; bitmap: ImageBitmap };

export type WorkerResponse =
  | { type: 'ready'; model: ModelInfo }
  | { type: 'missing' }
  | { type: 'failed'; message: string }
  | { type: 'result'; detections: Detection[]; inferMs: number }
  | { type: 'board'; board: Board | null };
