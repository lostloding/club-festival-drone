'use client';

import { inputSizes, resolutions, type CameraSettings } from '@/lib/camera/settings';
import { builtInCamera } from '@/lib/camera/devices';
import { field, panel, plainButton } from '@/components/ui';
import { useCamera } from './camera-provider';


export function CameraControls() {
  const { devices, activeDeviceId, settings, updateSettings, model, status, stop } = useCamera();
  const builtIn = devices.length > 0 ? builtInCamera(devices) : null;
  const percent = Math.round(settings.confidence * 100);

  return (
    <section aria-labelledby="camera-controls" className={`space-y-6 ${panel}`}>
      <h2 id="camera-controls" className="text-xl font-extrabold">카메라 조절</h2>

      <label className="block font-semibold">
        사용할 카메라
        <select
          className={field}
          disabled={devices.length === 0}
          value={activeDeviceId ?? settings.deviceId ?? ''}
          onChange={(event) => updateSettings({ deviceId: event.target.value })}
        >
          {devices.length === 0 && <option value="">카메라를 켜면 고를 수 있어요</option>}
          {devices.map((device, index) => (
            <option key={device.deviceId} value={device.deviceId}>
              {device.label || `카메라 ${index + 1}`}
              {devices.length > 1 && device === builtIn ? ' (기본)' : ''}
            </option>
          ))}
        </select>
      </label>

      <div>
        <label htmlFor="confidence" className="flex justify-between font-semibold">
          신뢰도 기준 <output className="tabular-nums">{percent}%</output>
        </label>
        <input
          id="confidence"
          type="range"
          min={5}
          max={95}
          step={5}
          value={percent}
          onChange={(event) => updateSettings({ confidence: Number(event.target.value) / 100 })}
          className="mt-2 w-full"
          aria-describedby="confidence-help"
        />
        <p id="confidence-help" className="text-sm text-muted">엉뚱한 물체가 잡히면 올리고, 자주 놓치면 내리세요.</p>
      </div>

      <label className="block font-semibold">
        카메라 해상도
        <select
          className={field}
          value={settings.resolution}
          onChange={(event) => updateSettings({ resolution: event.target.value as CameraSettings['resolution'] })}
        >
          {Object.entries(resolutions).map(([value, { label }]) => (
            <option key={value} value={value}>{label}</option>
          ))}
        </select>
      </label>

      <fieldset disabled={Boolean(model?.fixedSize)}>
        <legend className="font-semibold">인식 방식</legend>
        <div className="mt-1 grid grid-cols-3 gap-2">
          {inputSizes.map(({ value, label }) => (
            <label key={value} className="cursor-pointer rounded-2xl border-2 border-edge px-2 py-2.5 text-center has-checked:border-pad has-checked:bg-pad has-checked:font-bold has-checked:text-white has-focus-visible:outline-3 has-focus-visible:outline-offset-2 has-focus-visible:outline-pad">
              <input
                type="radio"
                name="input-size"
                className="sr-only"
                checked={settings.inputSize === value}
                onChange={() => updateSettings({ inputSize: value })}
              />
              {label}
            </label>
          ))}
        </div>
        <p className="mt-2 text-sm text-muted">
          {model?.fixedSize
            ? '지금 모델은 인식 방식이 정해져 있어 바꿀 수 없어요.'
            : 'FPS가 낮으면 "빠르게", 드론이 작게 보이면 "정밀하게"를 고르세요.'}
        </p>
      </fieldset>

      <label className="flex cursor-pointer items-center gap-3 font-semibold">
        <input
          type="checkbox"
          className="size-5"
          checked={settings.mirror}
          onChange={(event) => updateSettings({ mirror: event.target.checked })}
        />
        좌우 반전
      </label>

      {status === 'live' && (
        <button onClick={stop} className={`w-full ${plainButton}`}>
          카메라 끄기
        </button>
      )}
    </section>
  );
}
