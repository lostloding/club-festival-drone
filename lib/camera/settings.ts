export type CameraSettings = {
  deviceId: string | null;
  confidence: number;
  resolution: '480' | '720' | '1080';
  inputSize: 320 | 480 | 640;
  mirror: boolean;
  // 착지 점수를 카메라가 바로 넣는다. 끄면 심판이 눌러야 들어간다.
  autoScore: boolean;
};

export const resolutions = {
  '480': { width: 640, height: 480, label: '640×480' },
  '720': { width: 1280, height: 720, label: '1280×720' },
  '1080': { width: 1920, height: 1080, label: '1920×1080' },
} as const;

export const inputSizes = [
  { value: 320, label: '빠르게' },
  { value: 480, label: '보통' },
  { value: 640, label: '정밀하게' },
] as const;

export const defaultSettings: CameraSettings = {
  deviceId: null,
  confidence: 0.4,
  resolution: '720',
  inputSize: 480,
  mirror: false,
  autoScore: true,
};

const KEY = 'drone-camera-settings';

export function readSettings(): CameraSettings {
  try {
    const saved = JSON.parse(localStorage.getItem(KEY) ?? '{}');
    return {
      deviceId: typeof saved.deviceId === 'string' ? saved.deviceId : null,
      confidence: saved.confidence >= 0.05 && saved.confidence <= 0.95 ? saved.confidence : defaultSettings.confidence,
      resolution: saved.resolution in resolutions ? saved.resolution : defaultSettings.resolution,
      inputSize: inputSizes.some((size) => size.value === saved.inputSize) ? saved.inputSize : defaultSettings.inputSize,
      mirror: saved.mirror === true,
      autoScore: saved.autoScore !== false,
    };
  } catch {
    return defaultSettings;
  }
}

export function writeSettings(settings: CameraSettings) {
  try {
    localStorage.setItem(KEY, JSON.stringify(settings));
  } catch {
    // 저장이 막힌 브라우저에서도 이번 화면에서는 그대로 쓸 수 있다.
  }
}
