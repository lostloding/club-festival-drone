'use client';

import { createContext, use, useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { bounds, covers, createLandingTracker, STILL_MS } from '@/lib/board/landing';
import type { Board, LandingPoints } from '@/lib/board/types';
import { builtInCamera, listCameras } from '@/lib/camera/devices';
import { toProblem, type ProblemCode } from '@/lib/camera/errors';
import { defaultSettings, readSettings, resolutions, writeSettings, type CameraSettings } from '@/lib/camera/settings';
import type { Detection, ModelInfo, WorkerRequest, WorkerResponse } from '@/lib/detector/types';

export type CameraStatus = 'idle' | 'starting' | 'live' | 'problem';
export type ModelStatus = 'off' | 'loading' | 'ready' | 'missing' | 'failed';
type Stats = { fps: number; inferMs: number; drones: number; tops: number };

export type Scene = { detections: Detection[]; board: Board | null; here: LandingPoints | null };
// at은 드론이 멈춘 때(performance.now 기준)
export type Landing = { points: LandingPoints; at: number };

type CameraContextValue = {
  status: CameraStatus;
  problem: ProblemCode | null;
  stream: MediaStream | null;
  muted: boolean;
  devices: MediaDeviceInfo[];
  activeDeviceId: string | null;
  settings: CameraSettings;
  modelStatus: ModelStatus;
  model: ModelInfo | null;
  stats: Stats;
  board: Board | null;
  here: LandingPoints | null;
  landing: Landing | null;
  wakeLock: 'on' | 'off' | 'unsupported';
  pausedSeconds: number;
  start: () => void;
  stop: () => void;
  updateSettings: (patch: Partial<CameraSettings>) => void;
  dismissPaused: () => void;
  waitForFlight: () => void;
  onScene: (listener: (scene: Scene) => void) => () => void;
};

const CameraContext = createContext<CameraContextValue | null>(null);

export function useCamera() {
  const value = use(CameraContext);
  if (!value) throw new Error('CameraProvider가 필요해요.');
  return value;
}

const noStats: Stats = { fps: 0, inferMs: 0, drones: 0, tops: 0 };
const noScene: Scene = { detections: [], board: null, here: null };

const BOARD_SIZE = 640;
const BOARD_EVERY_MS = 1000;
const BOARD_LOST_MS = 5000;

function sameBoard(a: Board, b: Board) {
  return a.every((ring, i) => {
    const [before, after] = [bounds(ring), bounds(b[i])];
    return (['left', 'right', 'top', 'bottom'] as const).every((side) => Math.abs(before[side] - after[side]) < 0.004);
  });
}

async function openStream(settings: CameraSettings) {
  const { width, height } = resolutions[settings.resolution];
  const size = { width: { ideal: width }, height: { ideal: height }, frameRate: { ideal: 30 } };
  const request = (deviceId?: string) =>
    navigator.mediaDevices.getUserMedia({ audio: false, video: { ...size, ...(deviceId && { deviceId: { exact: deviceId } }) } });

  if (settings.deviceId) {
    try {
      return await request(settings.deviceId);
    } catch (error) {
      if (!(error instanceof DOMException) || !['OverconstrainedError', 'NotFoundError'].includes(error.name)) throw error;
    }
  }

  // 카메라 이름은 권한을 받은 뒤에야 보여서, 먼저 연 다음 내장 카메라가 아니면 바꾼다.
  const first = await request();
  const wanted = builtInCamera(await listCameras());
  if (!wanted || wanted.deviceId === first.getVideoTracks()[0].getSettings().deviceId) return first;
  first.getTracks().forEach((track) => track.stop());
  return request(wanted.deviceId);
}

export function CameraProvider({ children }: { children: ReactNode }) {
  const [status, setStatus] = useState<CameraStatus>('idle');
  const [problem, setProblem] = useState<ProblemCode | null>(null);
  const [stream, setStream] = useState<MediaStream | null>(null);
  const [muted, setMuted] = useState(false);
  const [devices, setDevices] = useState<MediaDeviceInfo[]>([]);
  const [settings, setSettings] = useState(defaultSettings);
  const [modelStatus, setModelStatus] = useState<ModelStatus>('off');
  const [model, setModel] = useState<ModelInfo | null>(null);
  const [stats, setStats] = useState(noStats);
  const [wakeLock, setWakeLock] = useState<'on' | 'off' | 'unsupported'>('off');
  const [pausedSeconds, setPausedSeconds] = useState(0);

  const [board, setBoard] = useState<Board | null>(null);
  const [here, setHere] = useState<LandingPoints | null>(null);
  const [landing, setLanding] = useState<Landing | null>(null);

  const settingsRef = useRef(settings);
  const streamRef = useRef<MediaStream | null>(null);
  const attempt = useRef(0);
  const workerRef = useRef<Worker | null>(null);
  const busy = useRef(false);
  const meter = useRef({ frames: 0, inferMs: 0, drones: 0, tops: 0 });
  const listeners = useRef(new Set<(scene: Scene) => void>());
  const scene = useRef(noScene);
  const boardSeenAt = useRef(0);
  const tracker = useRef(createLandingTracker());
  const wasLanded = useRef<LandingPoints | null>(null);

  useEffect(() => {
    const saved = readSettings();
    settingsRef.current = saved;
    setSettings(saved);
  }, []);

  const showScene = useCallback((patch: Partial<Scene>) => {
    const next = { ...scene.current, ...patch };
    if (next.board !== scene.current.board) setBoard(next.board);
    if (next.here !== scene.current.here) setHere(next.here);
    scene.current = next;
    listeners.current.forEach((listener) => listener(next));
  }, []);

  const clearScene = useCallback(() => {
    tracker.current.reset();
    wasLanded.current = null;
    setLanding(null);
    showScene(noScene);
  }, [showScene]);

  const seeDrones = useCallback(
    (detections: Detection[]) => {
      const { board: current } = scene.current;
      if (!current) return showScene({ detections, here: null });
      const { here: now, landed } = tracker.current.update(detections, current, performance.now());
      // 판 밖에 세워 둔 드론은 착지로 보지 않는다.
      if (landed && landed !== wasLanded.current) setLanding({ points: landed, at: performance.now() - STILL_MS });
      wasLanded.current = landed;
      showScene({ detections, here: now });
    },
    [showScene],
  );

  const seeBoard = useCallback(
    (found: Board | null) => {
      const { board: current, detections } = scene.current;
      const now = performance.now();
      if (!found) {
        // 드론이 줄을 가리는 동안에는 마지막으로 찾은 자리를 그대로 쓴다.
        if (detections.length) boardSeenAt.current = now;
        else if (current && now - boardSeenAt.current > BOARD_LOST_MS) showScene({ board: null, here: null });
        return;
      }
      boardSeenAt.current = now;
      if (current && (sameBoard(current, found) || detections.some((drone) => covers(found, drone)))) return;
      showScene({ board: found });
    },
    [showScene],
  );

  const release = useCallback(() => {
    streamRef.current?.getTracks().forEach((track) => track.stop());
    streamRef.current = null;
    setStream(null);
    setMuted(false);
    setStats(noStats);
    clearScene();
  }, [clearScene]);

  const loadModel = useCallback(() => {
    if (workerRef.current) return;
    const worker = new Worker(new URL('../../lib/detector/worker.ts', import.meta.url), { type: 'module' });
    workerRef.current = worker;
    setModelStatus('loading');
    const fail = () => {
      worker.terminate();
      if (workerRef.current === worker) workerRef.current = null;
      busy.current = false;
      setModelStatus('failed');
      clearScene();
    };
    worker.onerror = fail;
    worker.onmessage = ({ data }: MessageEvent<WorkerResponse>) => {
      if (data.type === 'ready') {
        setModel(data.model);
        setModelStatus('ready');
      } else if (data.type === 'missing') {
        worker.terminate();
        workerRef.current = null;
        setModelStatus('missing');
      } else if (data.type === 'failed') {
        fail();
      } else if (data.type === 'board') {
        if (streamRef.current) seeBoard(data.board);
      } else {
        busy.current = false;
        meter.current.frames += 1;
        meter.current.inferMs = data.inferMs;
        meter.current.drones = data.detections.length;
        meter.current.tops = data.detections.filter(({ top }) => top).length;
        if (streamRef.current) seeDrones(data.detections);
      }
    };
    worker.postMessage({ type: 'load', origin: location.origin } satisfies WorkerRequest);
  }, [clearScene, seeBoard, seeDrones]);

  const start = useCallback(async () => {
    const current = ++attempt.current;
    release();
    setProblem(null);
    if (!navigator.mediaDevices?.getUserMedia) {
      setProblem('insecure');
      setStatus('problem');
      return;
    }
    setStatus('starting');
    try {
      const next = await openStream(settingsRef.current);
      if (current !== attempt.current) {
        next.getTracks().forEach((track) => track.stop());
        return;
      }
      const [track] = next.getVideoTracks();
      track.onended = () => {
        if (streamRef.current !== next) return;
        release();
        setProblem('disconnected');
        setStatus('problem');
      };
      track.onmute = () => setMuted(true);
      track.onunmute = () => setMuted(false);
      streamRef.current = next;
      setStream(next);
      setMuted(track.muted);
      setStatus('live');
      loadModel();
      setDevices(await listCameras());
    } catch (error) {
      if (current !== attempt.current) return;
      setProblem(toProblem(error));
      setStatus('problem');
    }
  }, [loadModel, release]);

  const stop = useCallback(() => {
    attempt.current += 1;
    release();
    setProblem(null);
    setStatus('idle');
  }, [release]);

  const updateSettings = useCallback(
    (patch: Partial<CameraSettings>) => {
      const next = { ...settingsRef.current, ...patch };
      settingsRef.current = next;
      setSettings(next);
      writeSettings(next);
      if ((patch.deviceId || patch.resolution) && streamRef.current) void start();
    },
    [start],
  );

  useEffect(() => {
    if (!navigator.mediaDevices) return;
    const refresh = () => void listCameras().then(setDevices);
    navigator.mediaDevices.addEventListener('devicechange', refresh);
    return () => navigator.mediaDevices.removeEventListener('devicechange', refresh);
  }, []);

  useEffect(
    () => () => {
      attempt.current += 1;
      streamRef.current?.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
      workerRef.current?.terminate();
      workerRef.current = null;
    },
    [],
  );

  // 다른 탭으로 옮겨도 인식이 이어지도록 화면에 없는 video에서 프레임을 가져온다.
  useEffect(() => {
    if (!stream || modelStatus !== 'ready' || !model) return;
    const video = document.createElement('video');
    video.muted = true;
    video.playsInline = true;
    video.srcObject = stream;
    void video.play().catch(() => {});
    busy.current = false;

    let frame = 0;
    let lastTime = -1;
    let ended = false;

    const capture = async () => {
      const longSide = model.fixedSize ?? settingsRef.current.inputSize;
      const scale = longSide / Math.max(video.videoWidth, video.videoHeight);
      const width = Math.round(video.videoWidth * scale);
      const height = Math.round(video.videoHeight * scale);
      const pad = (value: number) => model.fixedSize ?? Math.ceil(value / 32) * 32;
      const bitmap = await createImageBitmap(video, { resizeWidth: width, resizeHeight: height, resizeQuality: 'low' });
      if (ended || !workerRef.current) return bitmap.close();
      const message: WorkerRequest = {
        type: 'frame',
        bitmap,
        inputWidth: pad(width),
        inputHeight: pad(height),
        confidence: settingsRef.current.confidence,
      };
      workerRef.current.postMessage(message, [bitmap]);
    };

    const lookForBoard = async () => {
      if (video.readyState < 2 || !video.videoWidth) return;
      const scale = BOARD_SIZE / Math.max(video.videoWidth, video.videoHeight);
      const bitmap = await createImageBitmap(video, {
        resizeWidth: Math.round(video.videoWidth * scale),
        resizeHeight: Math.round(video.videoHeight * scale),
        resizeQuality: 'medium',
      });
      if (ended || !workerRef.current) return bitmap.close();
      workerRef.current.postMessage({ type: 'board', bitmap } satisfies WorkerRequest, [bitmap]);
    };

    const tick = () => {
      frame = requestAnimationFrame(tick);
      if (busy.current || video.readyState < 2 || !video.videoWidth || video.currentTime === lastTime) return;
      lastTime = video.currentTime;
      busy.current = true;
      capture().catch(() => {
        busy.current = false;
      });
    };
    frame = requestAnimationFrame(tick);

    const boardTimer = setInterval(() => void lookForBoard().catch(() => {}), BOARD_EVERY_MS);

    let since = performance.now();
    meter.current.frames = 0;
    const timer = setInterval(() => {
      const now = performance.now();
      const { frames, inferMs, drones, tops } = meter.current;
      setStats({ fps: (frames * 1000) / (now - since), inferMs, drones, tops });
      meter.current.frames = 0;
      since = now;
    }, 1000);

    return () => {
      ended = true;
      cancelAnimationFrame(frame);
      clearInterval(timer);
      clearInterval(boardTimer);
      video.srcObject = null;
    };
  }, [stream, modelStatus, model]);

  useEffect(() => {
    if (!stream) return;
    let lock: WakeLockSentinel | null = null;
    let ended = false;
    let hiddenAt = 0;

    const keepAwake = async () => {
      if (!('wakeLock' in navigator)) return setWakeLock('unsupported');
      try {
        const next = await navigator.wakeLock.request('screen');
        if (ended) return void next.release();
        lock = next;
        setWakeLock('on');
        next.addEventListener('release', () => lock === next && setWakeLock('off'));
      } catch {
        setWakeLock('off');
      }
    };
    const onVisibility = () => {
      if (document.hidden) {
        hiddenAt = Date.now();
        return;
      }
      if (hiddenAt) setPausedSeconds(Math.max(1, Math.round((Date.now() - hiddenAt) / 1000)));
      hiddenAt = 0;
      void keepAwake();
    };

    void keepAwake();
    document.addEventListener('visibilitychange', onVisibility);
    return () => {
      ended = true;
      document.removeEventListener('visibilitychange', onVisibility);
      void lock?.release();
      setWakeLock('off');
    };
  }, [stream]);

  const dismissPaused = useCallback(() => setPausedSeconds(0), []);
  const waitForFlight = useCallback(() => {
    tracker.current.waitForFlight(performance.now());
    wasLanded.current = null;
    setLanding(null);
  }, []);
  const onScene = useCallback((listener: (scene: Scene) => void) => {
    listeners.current.add(listener);
    listener(scene.current);
    return () => void listeners.current.delete(listener);
  }, []);

  const activeDeviceId = stream?.getVideoTracks()[0]?.getSettings().deviceId ?? null;
  const value = useMemo(
    () => ({
      status, problem, stream, muted, devices, activeDeviceId, settings, modelStatus, model, stats, board, here,
      landing, wakeLock, pausedSeconds, start, stop, updateSettings, dismissPaused, waitForFlight, onScene,
    }),
    [status, problem, stream, muted, devices, activeDeviceId, settings, modelStatus, model, stats, board, here,
      landing, wakeLock, pausedSeconds, start, stop, updateSettings, dismissPaused, waitForFlight, onScene],
  );

  return <CameraContext value={value}>{children}</CameraContext>;
}
