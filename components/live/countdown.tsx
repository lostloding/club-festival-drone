'use client';

import { useServerTime } from './use-server-time';

type Props = {
  deadline: number;
  now: number;
  // 있으면 그때까지는 시작 전 카운트다운(3, 2, 1)을 보여 준다.
  goAt?: number | null;
  className?: string;
};

export function Countdown({ deadline, now, goAt, className }: Props) {
  const time = useServerTime(now);
  const ready = goAt ? Math.ceil((goAt - time) / 1000) : 0;
  const seconds = Math.max(0, Math.ceil((deadline - time) / 1000));
  return (
    <span role="timer" className={`tabular-nums ${className ?? ''}`}>
      {ready > 0 ? ready : `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`}
    </span>
  );
}
