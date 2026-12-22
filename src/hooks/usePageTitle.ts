/**
 * usePageTitle - title of the browser tab while a page is open.
 */
import { useEffect } from 'react';

const APPLICATION = 'Ashes of War';

export function usePageTitle(title: string | undefined) {
  useEffect(() => {
    document.title = title ? `${title} · ${APPLICATION}` : APPLICATION;
    return () => {
      document.title = APPLICATION;
    };
  }, [title]);
}
