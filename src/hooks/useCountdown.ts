import { useEffect, useRef, useState } from "react";

export interface CountdownState {
  remainingMs: number;
  secondsLeft: number;
  progress: number;
}

export function useCountdown(
  phaseEndsAt: number | null,
  totalDurationSec: number,
  clockOffset: number,
  onTickSecond?: (secondsLeft: number) => void
): CountdownState {
  const onTickRef = useRef(onTickSecond);
  onTickRef.current = onTickSecond;
  const lastReportedSecRef = useRef<number | null>(null);

  const compute = (): CountdownState => {
    if (phaseEndsAt === null) {
      return { remainingMs: 0, secondsLeft: 0, progress: 0 };
    }
    const serverNow = Date.now() + clockOffset;
    const remainingMs = Math.max(0, phaseEndsAt - serverNow);
    const secondsLeft = Math.ceil(remainingMs / 1000);
    const totalMs = Math.max(1000, totalDurationSec * 1000);
    const progress = Math.min(1, Math.max(0, remainingMs / totalMs));
    return { remainingMs, secondsLeft, progress };
  };

  const [state, setState] = useState<CountdownState>(compute);

  useEffect(() => {
    lastReportedSecRef.current = null;
    setState(compute());
    if (phaseEndsAt === null) return;

    const interval = window.setInterval(() => {
      const next = compute();
      setState(next);
      if (
        lastReportedSecRef.current !== null &&
        next.secondsLeft !== lastReportedSecRef.current
      ) {
        onTickRef.current?.(next.secondsLeft);
      }
      lastReportedSecRef.current = next.secondsLeft;
    }, 100);

    return () => window.clearInterval(interval);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phaseEndsAt, totalDurationSec, clockOffset]);

  return state;
}
