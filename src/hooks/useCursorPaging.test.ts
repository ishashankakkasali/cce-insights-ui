import { describe, expect, it } from 'vitest';
import { act, renderHook } from '@testing-library/react';
import { useCursorPaging } from './useCursorPaging';

describe('useCursorPaging', () => {
  it('goes forward, back one page at a time, and back to the first page', () => {
    const { result } = renderHook(() => useCursorPaging());
    expect(result.current).toMatchObject({ page: 1, cursor: undefined });

    act(() => result.current.next('c2'));
    act(() => result.current.next('c3'));
    expect(result.current).toMatchObject({ page: 3, cursor: 'c3' });

    act(() => result.current.previous());
    expect(result.current).toMatchObject({ page: 2, cursor: 'c2' });

    act(() => result.current.next('c3'));
    act(() => result.current.reset());
    expect(result.current).toMatchObject({ page: 1, cursor: undefined });
  });

  it('stays on the first page when asked to go back from it', () => {
    const { result } = renderHook(() => useCursorPaging());
    act(() => result.current.previous());
    expect(result.current).toMatchObject({ page: 1, cursor: undefined });
  });
});
