import { useEffect, useState } from 'react';

// 폰 시계가 틀려도 맞도록, 화면을 받을 때의 서버 시각(now)과의 차이로 센 지금 시각.
export function useServerTime(now: number, everyMs = 200) {
  const [time, setTime] = useState(now);

  useEffect(() => {
    const offset = now - performance.now();
    const tick = () => setTime(performance.now() + offset);
    tick();
    const timer = setInterval(tick, everyMs);
    return () => clearInterval(timer);
  }, [now, everyMs]);

  return time;
}
