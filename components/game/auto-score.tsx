'use client';

import { useCallback, useEffect, useRef } from 'react';
import { useGame, useQueue } from '@/components/admin/admin-live';
import { useCamera } from '@/components/camera/camera-provider';

const TRIES = 4;
const RETRY_MS = 1000;
const CLOCK_SLACK_MS = 300;

// 카메라가 본 착지를 점수로 넣는다. 화면에는 아무것도 그리지 않는다.
export function AutoScore() {
  const { landing, settings, waitForFlight } = useCamera();
  const { turn, now } = useQueue().queue;
  const { game, act } = useGame();
  const offset = useRef(0);
  const since = useRef(0);
  const goAt = turn?.goAt ?? null;

  useEffect(() => {
    offset.current = now - performance.now();
  }, [now]);

  const startOver = useCallback(() => {
    since.current = performance.now();
    waitForFlight();
  }, [waitForFlight]);

  // 앞 게임에서 내려앉은 드론이 다음 게임 점수가 되지 않게, 게임이 바뀔 때와 출발할 때 새로 본다.
  useEffect(startOver, [game.number, startOver]);
  useEffect(() => {
    const left = goAt === null ? 0 : goAt - performance.now() - offset.current;
    if (left <= 0) return;
    const timer = setTimeout(startOver, left);
    return () => clearTimeout(timer);
  }, [goAt, startOver]);

  const wanted = settings.autoScore && game.landingBy !== 'judge' && game.landing !== landing?.points ? landing : null;
  useEffect(() => {
    if (!wanted || wanted.at < since.current) return;
    const at = wanted.at + offset.current;
    if (turn && (goAt === null || at < goAt || at > turn.deadline + CLOCK_SLACK_MS)) return;
    let ended = false;
    void (async () => {
      for (let count = 0; count < TRIES && !ended; count += 1) {
        if ((await act({ type: 'landing', points: wanted.points, by: 'camera' }, { quiet: true })) !== 'lost') return;
        await new Promise((done) => setTimeout(done, RETRY_MS));
      }
    })();
    return () => {
      ended = true;
    };
  }, [act, goAt, turn, wanted]);

  return null;
}
