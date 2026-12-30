import { useCallback, useState } from 'react';
import { useResetOnScopeChange } from './useResetOnScopeChange';

/**
 * Paging through a list the API pages with a cursor. A cursor only leads forward, so this keeps
 * the cursor of every page visited: Previous goes back to the one before, and First drops them all.
 */
export function useCursorPaging() {
  // cursors[i] starts page i + 1; the first page has none.
  const [cursors, setCursors] = useState<(string | undefined)[]>([undefined]);

  const next = useCallback((cursor: string) => setCursors((c) => [...c, cursor]), []);
  const previous = useCallback(() => setCursors((c) => (c.length > 1 ? c.slice(0, -1) : c)), []);
  const reset = useCallback(() => setCursors([undefined]), []);
  // A new facility or county is a new list: start again from its first page.
  useResetOnScopeChange(reset);

  return { cursor: cursors[cursors.length - 1], page: cursors.length, next, previous, reset };
}
