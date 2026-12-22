/**
 * useCount - number that counts up or down to its new value. It always ends in the exact figure, also
 * if it changes again halfway. It does not count for those who ask for less motion.
 */
import { useEffect, useRef, useState } from 'react';

const DURATION = 450;

export function useCount(value: number): number {
  const [shown, setShown] = useState(value);
  const current = useRef(value);

  useEffect(() => {
    const from = current.current;
    if (from === value) return;
    const isStill = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    const start = performance.now();
    let frame = requestAnimationFrame(function step() {
      const progress = isStill ? 1 : Math.min(1, (performance.now() - start) / DURATION);
      current.current = progress === 1 ? value : Math.round(from + (value - from) * (1 - (1 - progress) ** 3));
      setShown(current.current);
      if (progress < 1) frame = requestAnimationFrame(step);
    });
    return () => cancelAnimationFrame(frame);
  }, [value]);

  return shown;
}
