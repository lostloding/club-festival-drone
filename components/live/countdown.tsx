'use client';

import { useEffect, useState } from 'react';

// 폰 시계가 틀려도 맞게 보이도록, 화면을 받을 때의 서버 시각(now)과의 차이로 센다.
export function Countdown({ deadline, now, className }: { deadline: number; now: number; className?: string }) {
  const [left, setLeft] = useState(deadline - now);

  useEffect(() => {
    const until = performance.now() + deadline - now;
    const tick = () => setLeft(until - performance.now());
    tick();
    const timer = setInterval(tick, 250);
    return () => clearInterval(timer);
  }, [deadline, now]);

  const seconds = Math.max(0, Math.ceil(left / 1000));
  return (
    <span role="timer" className={`tabular-nums ${className ?? ''}`}>
      {Math.floor(seconds / 60)}:{String(seconds % 60).padStart(2, '0')}
    </span>
  );
}
