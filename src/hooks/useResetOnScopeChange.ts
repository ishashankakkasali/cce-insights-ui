import { useContext, useEffect, useRef } from 'react';
import { FilterContext } from '../context/FilterContext';

/**
 * Calls {@code reset} whenever the global Facility or County filter changes, but not on the first
 * render: a paged table then starts again from its first page instead of showing a page past the
 * end of its new, shorter list.
 */
export function useResetOnScopeChange(reset: () => void) {
  const { facilityId, county } = useContext(FilterContext);
  const resetRef = useRef(reset);
  resetRef.current = reset;
  const firstRender = useRef(true);
  useEffect(() => {
    if (firstRender.current) {
      firstRender.current = false;
      return;
    }
    resetRef.current();
  }, [facilityId, county]);
}
