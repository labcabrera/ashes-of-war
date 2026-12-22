/**
 * useCatalogueParams - reads and writes the catalogue search in the page address, which is its
 * only state. Unknown values are ignored.
 */
import { useLocation, useSearchParams, type Location } from 'react-router-dom';

type ParamValue = string | number | readonly string[] | undefined;

export interface NumericRange {
  min: number;
  max: number;
}

export function rangeOf<T>(items: T[], lowest: (item: T) => number, highest: (item: T) => number): NumericRange {
  return { min: Math.min(...items.map(lowest)), max: Math.max(...items.map(highest)) };
}

export function useCatalogueParams() {
  const [params, setParams] = useSearchParams();

  return {
    text: (key: string) => params.get(key) ?? '',
    option: <T extends string>(key: string, options: readonly T[]): T | undefined =>
      options.find((option) => option === params.get(key)),
    options: <T extends string>(key: string, options: readonly T[]): T[] => {
      const selected = params.getAll(key);
      return options.filter((option) => selected.includes(option));
    },
    /** A number inside the bounds that restricts the search, or undefined. */
    number: (key: string, { min, max }: NumericRange): number | undefined => {
      const text = params.get(key);
      const value = Number(text);
      return text && value >= min && value <= max ? value : undefined;
    },
    /**
     * Changes some parameters; empty values are removed. Any change goes back to the first page.
     * Continuous edits (typing, dragging) replace the history entry instead of adding one.
     */
    update: (changes: Record<string, ParamValue>, { replace = false } = {}) => {
      const next = new URLSearchParams(params);
      next.delete('page');
      for (const [key, value] of Object.entries(changes)) {
        next.delete(key);
        for (const item of Array.isArray(value) ? value : [value]) {
          if (item !== undefined && item !== '') next.append(key, String(item));
        }
      }
      // Without flushSync the page lags behind, and a quick second change would undo this one.
      setParams(next, { replace, flushSync: true, preventScrollReset: true });
    },
  };
}

interface PageState {
  /** Address of the list as the user left it, passed along when opening a profile. */
  catalogue?: unknown;
  /** Position of that list on the screen. */
  catalogueScroll?: string;
  /** Position to restore in a page opened with a link. */
  scroll?: string;
}

/** Identifies the position of a page. Going back to a list with its link restores it, as the browser does. */
export const scrollKey = ({ key, state }: Location): string => (state as PageState | null)?.scroll ?? key;

/** What a list passes to the profiles it opens, for `useCatalogueLink`. */
export function useProfileState(): PageState {
  const location = useLocation();
  return { catalogue: location.pathname + location.search, catalogueScroll: scrollKey(location) };
}

/** Link of a profile to the list it was opened from. */
export function useCatalogueLink(fallback: string): { to: string; state?: PageState } {
  const state = useLocation().state as PageState | null;
  return typeof state?.catalogue === 'string'
    ? { to: state.catalogue, state: { scroll: state.catalogueScroll } }
    : { to: fallback };
}
