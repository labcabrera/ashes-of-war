import { act, renderHook, waitFor } from '@testing-library/react';
import { expect, it } from 'vitest';
import { useCount } from '../../src/hooks/useCount';

it('starts in the value, passes through others and ends in the exact figure after quick changes', async () => {
  const seen: number[] = [];
  const { result, rerender } = renderHook(({ value }) => {
    const shown = useCount(value);
    seen.push(shown);
    return shown;
  }, { initialProps: { value: 100 } });
  expect(result.current).toBe(100);

  rerender({ value: 400 });
  await act(() => new Promise((resolve) => setTimeout(resolve, 100)));
  rerender({ value: 137 });
  await waitFor(() => expect(result.current).toBe(137));
  expect(seen.some((shown) => shown > 100 && shown < 400 && shown !== 137)).toBe(true);
  await act(() => new Promise((resolve) => setTimeout(resolve, 60)));
  expect(result.current).toBe(137);
});
