/**
 * useCurrentInView - ref of a list that scrolls on its own, which keeps its current element (`aria-current`) in sight.
 */
import { useLayoutEffect, useRef } from 'react';

export function useCurrentInView(current: string | undefined) {
  const ref = useRef<HTMLElement>(null);
  useLayoutEffect(() => {
    const list = ref.current;
    const element = list?.querySelector('[aria-current]');
    if (!list || !element) return;
    const box = element.getBoundingClientRect();
    const { top } = list.getBoundingClientRect();
    if (box.top >= top && box.bottom <= top + list.clientHeight) return;
    // Only the list moves: scrollIntoView would also move the page.
    list.scrollTop += box.top + box.height / 2 - (top + list.clientHeight / 2);
  }, [current]);
  return ref;
}
