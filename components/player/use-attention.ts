import { useEffect, useRef } from 'react';
import type { PlayerStatus } from '@/lib/queue/queue';

function chime(context: AudioContext) {
  [660, 880, 1175].forEach((pitch, index) => {
    const at = context.currentTime + index * 0.18;
    const tone = context.createOscillator();
    const volume = context.createGain();
    tone.frequency.value = pitch;
    volume.gain.setValueAtTime(0.0001, at);
    volume.gain.exponentialRampToValueAtTime(0.5, at + 0.02);
    volume.gain.exponentialRampToValueAtTime(0.0001, at + 0.5);
    tone.connect(volume).connect(context.destination);
    tone.start(at);
    tone.stop(at + 0.55);
  });
}

// 화면을 켜 둔 사람에게 소리와 진동으로 알린다. 폰은 한 번이라도 눌러야 소리를 낼 수 있다.
export function useAttention(status: PlayerStatus | null) {
  const audio = useRef<AudioContext | null>(null);
  const before = useRef(status);

  useEffect(() => {
    const prepare = () => {
      audio.current ??= new AudioContext();
      void audio.current.resume();
    };
    // 아이폰은 화면을 껐다 켜면 소리가 멈춰 있어서 돌아올 때 다시 잇는다.
    const resume = () => {
      if (!document.hidden) void audio.current?.resume().catch(() => {});
    };
    window.addEventListener('pointerup', prepare);
    document.addEventListener('visibilitychange', resume);
    return () => {
      window.removeEventListener('pointerup', prepare);
      document.removeEventListener('visibilitychange', resume);
    };
  }, []);

  useEffect(() => {
    const was = before.current;
    before.current = status;
    if (!was || was === status || (status !== 'called' && status !== 'scoring')) return;
    if (audio.current?.state === 'running') chime(audio.current);
    navigator.vibrate?.(status === 'called' ? [300, 150, 300, 150, 600] : 400);
  }, [status]);
}

// 줄을 선 동안 화면이 저절로 꺼지지 않게 한다. 배터리를 아끼는 중이면 폰이 거절할 수 있다.
export function useAwake(active: boolean) {
  useEffect(() => {
    if (!active || !('wakeLock' in navigator)) return;
    let ended = false;
    let lock: WakeLockSentinel | null = null;
    const hold = async () => {
      if (document.hidden) return;
      const next = await navigator.wakeLock.request('screen').catch(() => null);
      if (ended) void next?.release();
      else lock = next;
    };
    void hold();
    document.addEventListener('visibilitychange', hold);
    return () => {
      ended = true;
      document.removeEventListener('visibilitychange', hold);
      void lock?.release();
    };
  }, [active]);
}
