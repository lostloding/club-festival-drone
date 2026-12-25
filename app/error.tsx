'use client';

import { useEffect } from 'react';
import { Screen } from '@/components/player/screen';
import { markButton } from '@/components/ui';

const RETRY_MS = 10_000;

export default function ErrorScreen({ error, retry }: { error: unknown; retry: () => void }) {
  useEffect(() => console.error(error), [error]);

  // 부스에 띄워 둔 화면은 누를 사람이 없으므로 스스로 다시 연다.
  useEffect(() => {
    const timer = setInterval(retry, RETRY_MS);
    return () => clearInterval(timer);
  }, [retry]);

  return (
    <Screen scene="day">
      <h1 className="crayon -ml-1 font-display text-[min(16vw,5rem)] leading-[1.1]">화면을 열지 못했어요</h1>
      <p className="over-art mt-3 text-lg font-bold">줄을 섰다면 순서는 그대로예요. 잠시 뒤 저절로 다시 열어요.</p>
      <button onClick={() => retry()} className={`mt-6 w-full px-5 py-3.5 text-xl ${markButton}`}>지금 다시 열기</button>
    </Screen>
  );
}
