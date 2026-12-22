/**
 * useCurrentInView - ref of a row that scrolls sideways, which shows its current element (`aria-current`).
 */
import { useLayoutEffect, useRef } from 'react';

export function useCurrentInView(current: string | null) {
  const ref = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const row = ref.current;
    const element = row?.querySelector('[aria-current]');
    if (!row || !element) return;
    // Only the row moves: scrollIntoView would also move the page.
    const { left, width } = element.getBoundingClientRect();
    row.scrollLeft += left + width / 2 - (row.getBoundingClientRect().left + row.clientWidth / 2);
  }, [current]);
  return ref;
}
