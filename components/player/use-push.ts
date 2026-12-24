'use client';

import { useCallback, useEffect, useState } from 'react';

export type PushStatus = 'checking' | 'off' | 'on' | 'blocked';

const toBytes = (key: string) => Uint8Array.from(atob(key.replace(/-/g, '+').replace(/_/g, '/')), (letter) => letter.charCodeAt(0));

async function save(method: 'POST' | 'DELETE', body: object) {
  const response = await fetch('/api/me/push', {
    method, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body), signal: AbortSignal.timeout(15_000),
  });
  if (!response.ok) throw new Error(`push ${response.status}`);
}

async function currentSubscription(key: string) {
  const registration = await navigator.serviceWorker.register('/sw.js');
  const subscription = await registration.pushManager.getSubscription();
  const made = subscription?.options.applicationServerKey;
  if (!subscription || !made) return { registration, subscription };
  const wanted = toBytes(key);
  if (new Uint8Array(made).every((byte, index) => byte === wanted[index])) return { registration, subscription };
  // 서버의 알림 열쇠가 바뀌면 예전 등록으로는 알림이 오지 않는다.
  await subscription.unsubscribe();
  return { registration, subscription: null };
}

export function usePush(key: string, usable: boolean) {
  const [status, setStatus] = useState<PushStatus>('checking');
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');

  // 전에 알림을 켠 폰이면 지금 줄 선 사람에게 다시 이어 준다.
  useEffect(() => {
    if (!usable) return;
    let ended = false;
    const show = (next: PushStatus) => !ended && setStatus(next);
    void (async () => {
      if (Notification.permission === 'denied') return show('blocked');
      const { subscription } = await currentSubscription(key);
      if (!subscription || Notification.permission !== 'granted') return show('off');
      await save('POST', subscription);
      show('on');
    })().catch(() => show('off'));
    return () => {
      ended = true;
    };
  }, [key, usable]);

  const turnOn = useCallback(async () => {
    setBusy(true);
    setMessage('');
    try {
      const permission = await Notification.requestPermission();
      if (permission === 'denied') setStatus('blocked');
      if (permission === 'granted') {
        const { registration, subscription } = await currentSubscription(key);
        await navigator.serviceWorker.ready;
        await save('POST', subscription ?? (await registration.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: toBytes(key) })));
        setStatus('on');
      }
    } catch {
      setMessage('알림을 켜지 못했어요. 다시 눌러 보고, 안 되면 화면을 켜 두세요.');
    }
    setBusy(false);
  }, [key]);

  const turnOff = useCallback(async () => {
    setBusy(true);
    setMessage('');
    try {
      const { subscription } = await currentSubscription(key);
      if (subscription) {
        await save('DELETE', { endpoint: subscription.endpoint });
        await subscription.unsubscribe();
      }
      setStatus('off');
    } catch {
      setMessage('알림을 끄지 못했어요. 다시 눌러 주세요.');
    }
    setBusy(false);
  }, [key]);

  return { status, busy, message, turnOn, turnOff };
}
