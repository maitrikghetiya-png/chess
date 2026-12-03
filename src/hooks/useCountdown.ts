import { useEffect, useState } from 'react';

export interface CountdownState {
  isActive: boolean;
  days: number;
  hours: number;
  minutes: number;
  seconds: number;
}

const INACTIVE_COUNTDOWN: CountdownState = {
  isActive: false,
  days: 0,
  hours: 0,
  minutes: 0,
  seconds: 0,
};

function computeCountdown(targetIso: string | null): CountdownState {
  if (!targetIso) return INACTIVE_COUNTDOWN;

  const targetMs = Date.parse(targetIso);
  if (Number.isNaN(targetMs)) return INACTIVE_COUNTDOWN;

  const diffMs = targetMs - Date.now();
  if (diffMs <= 0) return INACTIVE_COUNTDOWN;

  const totalSeconds = Math.floor(diffMs / 1000);
  const days = Math.floor(totalSeconds / 86400);
  const hours = Math.floor((totalSeconds % 86400) / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;

  return {
    isActive: true,
    days,
    hours,
    minutes,
    seconds,
  };
}

export function useCountdown(targetIso: string | null): CountdownState {
  const [countdown, setCountdown] = useState<CountdownState>(() =>
    computeCountdown(targetIso),
  );

  useEffect(() => {
    const initial = computeCountdown(targetIso);
    setCountdown(initial);

    if (!initial.isActive) return;

    const timerId = window.setInterval(() => {
      const next = computeCountdown(targetIso);
      setCountdown(next);
      if (!next.isActive) {
        window.clearInterval(timerId);
      }
    }, 1000);

    return () => window.clearInterval(timerId);
  }, [targetIso]);

  return countdown;
}
