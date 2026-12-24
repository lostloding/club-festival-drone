import * as ort from 'onnxruntime-web/webgpu';
import { findBoard } from '../board/find-board';
import { decode, type RawBox } from './decode';
import { matchTops } from './match-tops';
import { readNames } from './names';
import type { Backend, Box, ModelKind, WorkerRequest, WorkerResponse } from './types';

// 앞의 파일이 있으면 그것을 쓴다. 학습한 모델은 drone.onnx로 넣기만 하면 된다.
const candidates: { path: string; kind: ModelKind }[] = [
  { path: '/models/drone.onnx', kind: 'drone' },
  { path: '/models/drone-starter.onnx', kind: 'starter' },
];

const SLOW_MS = 100;

let session: ort.InferenceSession | null = null;
let backend: Backend = 'wasm';
let kind: ModelKind = 'starter';
let file: Uint8Array | null = null;
let topClass = -1;
let fixedSize: number | null = null;
let canvas: OffscreenCanvas | null = null;

const send = (message: WorkerResponse) => self.postMessage(message);

async function findModel(origin: string) {
  for (const candidate of candidates) {
    const response = await fetch(origin + candidate.path, { cache: 'no-cache' });
    if (response.status === 404) continue;
    if (!response.ok) throw new Error(`model ${response.status}`);
    return { kind: candidate.kind, file: new Uint8Array(await response.arrayBuffer()) };
  }
  return null;
}

async function open(target: Backend) {
  const next = await ort.InferenceSession.create(file!, { executionProviders: [target], graphOptimizationLevel: 'all' });
  const input = next.inputMetadata[0];
  const height = input?.isTensor ? input.shape[2] : null;
  fixedSize = typeof height === 'number' && height > 0 ? height : null;
  // 첫 실행은 준비 작업 때문에 느리고, WebGPU가 실제로 되는지도 여기서 드러난다.
  const size = fixedSize ?? 320;
  const blank = () => infer(next, new Float32Array(3 * size * size), size, size, 1);
  await blank();
  const started = performance.now();
  await blank();
  return { target, session: next, ms: performance.now() - started };
}

type Opened = Awaited<ReturnType<typeof open>>;

function adopt(opened: Opened) {
  session = opened.session;
  backend = opened.target;
}

async function infer(target: ort.InferenceSession, pixels: Float32Array, width: number, height: number, confidence: number) {
  const input = new ort.Tensor('float32', pixels, [1, 3, height, width]);
  const outputs = await target.run({ [target.inputNames[0]]: input });
  const output = outputs[target.outputNames[0]];
  // 덮개는 드론 안에 있는 것만 인정하므로 기준을 낮춰도 엉뚱한 물건이 잡히지 않는다.
  const boxes = decode(output.data as Float32Array, output.dims, confidence / 2).filter(
    (box) => box.classId === topClass || box.score >= confidence,
  );
  input.dispose();
  for (const name of target.outputNames) outputs[name].dispose();
  return boxes;
}

async function hasGpu() {
  const gpu = (navigator as Navigator & { gpu?: { requestAdapter(): Promise<unknown> } }).gpu;
  return Boolean(await gpu?.requestAdapter().catch(() => null));
}

async function load(origin: string) {
  ort.env.wasm.wasmPaths = {
    mjs: `${origin}/ort/ort-wasm-simd-threaded.asyncify.mjs`,
    wasm: `${origin}/ort/ort-wasm-simd-threaded.asyncify.wasm`,
  };
  ort.env.wasm.numThreads = self.crossOriginIsolated ? Math.min(4, Math.max(1, navigator.hardwareConcurrency - 1)) : 1;
  ort.env.logLevel = 'error';

  const found = await findModel(origin);
  if (!found) return send({ type: 'missing' });
  ({ kind, file } = found);
  topClass = readNames(file).indexOf('drone_top');

  let best: Opened | null = null;
  if (await hasGpu()) {
    best = await open('webgpu').catch((error) => {
      console.warn('WebGPU를 쓸 수 없어 WASM으로 바꿔요.', error);
      return null;
    });
  }
  // 그래픽 성능이 약한 노트북은 WASM이 더 빠를 수 있어서, 느리면 둘을 재서 고른다.
  if (!best || best.ms > SLOW_MS) {
    const wasm = await open('wasm');
    if (!best || wasm.ms < best.ms) {
      await best?.session.release();
      best = wasm;
    } else {
      await wasm.session.release();
    }
  }
  adopt(best);
  send({ type: 'ready', model: { kind, backend, fixedSize } });
}

function toPixels(bitmap: ImageBitmap, width: number, height: number) {
  if (!canvas || canvas.width !== width || canvas.height !== height) canvas = new OffscreenCanvas(width, height);
  const context = canvas.getContext('2d', { willReadFrequently: true })!;
  const offsetX = Math.floor((width - bitmap.width) / 2);
  const offsetY = Math.floor((height - bitmap.height) / 2);
  context.fillStyle = 'rgb(114, 114, 114)';
  context.fillRect(0, 0, width, height);
  context.drawImage(bitmap, offsetX, offsetY);

  const { data } = context.getImageData(0, 0, width, height);
  const area = width * height;
  const pixels = new Float32Array(3 * area);
  for (let i = 0, p = 0; i < area; i++, p += 4) {
    pixels[i] = data[p] / 255;
    pixels[i + area] = data[p + 1] / 255;
    pixels[i + 2 * area] = data[p + 2] / 255;
  }
  return { pixels, offsetX, offsetY };
}

const clamp = (value: number) => Math.min(1, Math.max(0, value));

async function detect({ bitmap, inputWidth, inputHeight, confidence }: Extract<WorkerRequest, { type: 'frame' }>) {
  if (!session) return bitmap.close();
  const started = performance.now();
  const { pixels, offsetX, offsetY } = toPixels(bitmap, inputWidth, inputHeight);
  const { width, height } = bitmap;
  bitmap.close();

  let boxes;
  try {
    boxes = await infer(session, pixels, inputWidth, inputHeight, confidence);
  } catch (error) {
    if (backend !== 'webgpu') throw error;
    console.warn('WebGPU가 멈춰서 WASM으로 바꿔요.', error);
    adopt(await open('wasm'));
    send({ type: 'ready', model: { kind, backend, fixedSize } });
    boxes = await infer(session, pixels, inputWidth, inputHeight, confidence);
  }

  const toBox = (box: RawBox): Box => {
    const x = clamp((box.x1 - offsetX) / width);
    const y = clamp((box.y1 - offsetY) / height);
    return {
      x,
      y,
      width: clamp((box.x2 - offsetX) / width) - x,
      height: clamp((box.y2 - offsetY) / height) - y,
      score: box.score,
    };
  };
  const isTop = (box: RawBox) => box.classId === topClass;
  const pairs = matchTops(boxes.filter((box) => !isTop(box)), boxes.filter(isTop));
  const detections = pairs.map(({ drone, top }) => ({ ...toBox(drone), top: top && toBox(top) }));
  send({ type: 'result', detections, inferMs: performance.now() - started });
}

function lookForBoard(bitmap: ImageBitmap) {
  const { width, height } = bitmap;
  const context = new OffscreenCanvas(width, height).getContext('2d', { willReadFrequently: true })!;
  context.drawImage(bitmap, 0, 0);
  bitmap.close();
  const { data } = context.getImageData(0, 0, width, height);
  const gray = new Uint8Array(width * height);
  for (let i = 0, p = 0; i < gray.length; i++, p += 4) gray[i] = (data[p] * 77 + data[p + 1] * 150 + data[p + 2] * 29) >> 8;
  send({ type: 'board', board: findBoard(gray, width, height) });
}

self.onmessage = ({ data }: MessageEvent<WorkerRequest>) => {
  if (data.type === 'board') return lookForBoard(data.bitmap);
  const work = data.type === 'load' ? load(data.origin) : detect(data);
  work.catch((error: unknown) => {
    console.error(error);
    send({ type: 'failed', message: error instanceof Error ? error.message : String(error) });
  });
};
