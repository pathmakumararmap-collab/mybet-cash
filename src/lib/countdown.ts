import { useEffect, useState } from 'react';

/** A deposit can be cancelled for this long. The server decides; this only caps the display. */
export const CANCEL_WINDOW_SEC = 180;

/** Seconds left until `until` (phone clock, ms). Ticks every second, and stops at 0. */
export function useSecondsLeft(until?: number) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    if (!until) return;
    const tick = () => setNow(Date.now());
    const id = setInterval(tick, 1000);
    const first = setTimeout(tick, 0);
    return () => {
      clearInterval(id);
      clearTimeout(first);
    };
  }, [until]);
  if (!until) return 0;
  return Math.min(CANCEL_WINDOW_SEC, Math.max(0, Math.ceil((until - now) / 1000)));
}

/** 161 → "2:41" */
export function mmss(sec: number) {
  return `${Math.floor(sec / 60)}:${String(sec % 60).padStart(2, '0')}`;
}
