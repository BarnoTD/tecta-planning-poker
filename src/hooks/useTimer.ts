import { useEffect, useRef, useState } from 'react';
import type { Phase } from '@/lib/crdt-schema';

interface UseTimerReturn {
  remaining: number;
  progress: number;
  isExpired: boolean;
}

export default function useTimer(
  phase: Phase,
  phaseStartTime: number,
  votingDurationMs: number,
  onExpire?: () => void,
): UseTimerReturn {
  const [remaining, setRemaining] = useState(0);
  const [progress, setProgress] = useState(0);
  const [isExpired, setIsExpired] = useState(false);
  const expiredCalled = useRef(false);
  const onExpireRef = useRef(onExpire);
  onExpireRef.current = onExpire;

  useEffect(() => {
    expiredCalled.current = false;
    setIsExpired(false);

    if (phase !== 'voting' && phase !== 'commit') {
      setRemaining(0);
      setProgress(0);
      return;
    }

    let rafId: number;

    const tick = (): void => {
      const elapsed = Date.now() - phaseStartTime;
      const remainingMs = Math.max(0, votingDurationMs - elapsed);
      const secs = Math.ceil(remainingMs / 1000);
      const prog = votingDurationMs > 0 ? Math.min(1, elapsed / votingDurationMs) : 0;

      setRemaining(secs);
      setProgress(prog);

      if (remainingMs <= 0) {
        setIsExpired(true);
        if (!expiredCalled.current) {
          expiredCalled.current = true;
          onExpireRef.current?.();
        }
        return;
      }

      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(rafId);
    };
  }, [phase, phaseStartTime, votingDurationMs]);

  return { remaining, progress, isExpired };
}
