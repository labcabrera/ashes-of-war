/**
 * useSectionInView - shows the section named in the address, when its text appears and when the address changes.
 * ScrollRestoration works after this, so going back still returns to the position where the user was.
 */
import { useLayoutEffect } from 'react';
import { useLocation } from 'react-router-dom';

export function useSectionInView(html: string) {
  const { hash } = useLocation();
  useLayoutEffect(() => {
    const section = html && hash && document.getElementById(decodeURIComponent(hash.slice(1)));
    if (!section) return;
    section.scrollIntoView();
    // The keyboard continues from the section, as with any link of the browser.
    section.setAttribute('tabindex', '-1');
    section.focus({ preventScroll: true });
  }, [html, hash]);
}
