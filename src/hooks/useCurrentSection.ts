/**
 * useCurrentSection - section of the text that is being read, from the position of the page.
 */
import { useEffect, useState } from 'react';
import { useLocation } from 'react-router-dom';
import type { TextSection } from '../utils/asciidoc';

export function useCurrentSection(sections: TextSection[]): string | undefined {
  const [current, setCurrent] = useState<string>();
  const { hash, key } = useLocation();

  useEffect(() => {
    let frame = 0;
    // Position of the page after choosing a section, while the user does not move from it.
    let chosenAt: number | undefined;

    const update = () => {
      frame = 0;
      const headings = sections.flatMap(({ id }) => document.getElementById(id) ?? []);
      // Below what covers the top of the page, which is the same margin that a jump leaves.
      const passed = headings.filter((heading) =>
        heading.getBoundingClientRect().top <= parseFloat(getComputedStyle(heading).scrollMarginTop) + 8);
      const page = document.documentElement;
      const isAtEnd = page.scrollHeight > window.innerHeight + 2 && window.scrollY + window.innerHeight >= page.scrollHeight - 2;
      // The last sections may not reach the top of the page.
      const chosen = chosenAt === window.scrollY && headings.find(({ id }) => id === decodeURIComponent(hash.slice(1)));
      const heading = isAtEnd ? chosen || headings[headings.length - 1] : passed[passed.length - 1];
      setCurrent(heading?.id);
    };
    const schedule = () => {
      frame ||= requestAnimationFrame(update);
    };

    frame = requestAnimationFrame(() => {
      chosenAt = window.scrollY;
      update();
    });
    window.addEventListener('scroll', schedule, { passive: true });
    window.addEventListener('resize', schedule);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener('scroll', schedule);
      window.removeEventListener('resize', schedule);
    };
  }, [sections, hash, key]);

  return current;
}
