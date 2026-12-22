/**
 * useContent - a text of public/content, without waiting if it was loaded before.
 */
import { useEffect, useMemo, useState } from 'react';
import { loadContent, loadedContent } from '../utils/content';

export function useContent(url: string | undefined): { content?: string; failed: boolean } {
  // The address goes with the result, so that the answer to an earlier one is never shown.
  const [result, setResult] = useState<{ url: string; failed: boolean }>();

  useEffect(() => {
    if (!url || loadedContent(url) !== undefined) return;
    let cancelled = false;
    const finish = (failed: boolean) => !cancelled && setResult({ url, failed });
    loadContent(url).then(() => finish(false), () => finish(true));
    return () => {
      cancelled = true;
    };
  }, [url]);

  return { content: url && loadedContent(url), failed: result?.url === url && result?.failed === true };
}

/** The same for a JSON file, such as the index of a section. */
export function useJsonContent<T>(url: string): { data?: T; failed: boolean } {
  const { content, failed } = useContent(url);
  const data = useMemo(() => (content === undefined ? undefined : (JSON.parse(content) as T)), [content]);
  return { data, failed };
}
