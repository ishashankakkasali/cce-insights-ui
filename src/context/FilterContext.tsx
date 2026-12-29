import { createContext, useState, useCallback, type ReactNode } from 'react';
import { useSearchParams } from 'react-router-dom';
import { getDefaultDateRange } from '../utils/dates';
import { getEnv } from '../env';
import { areaFilter } from '../utils/areaFilter';

/** The County filter's value for the facilities with no county; the service reads `county=__none__` so. */
export const NO_COUNTY = '__none__';

/** How a county value reads to a person: "No county" (or "No district"...) for {@link NO_COUNTY}. */
export function countyLabel(county: string): string {
  return county === NO_COUNTY ? `No ${areaFilter()?.one ?? 'county'}` : county;
}

const defaultDays = Number(getEnv('VITE_DEFAULT_DATE_RANGE_DAYS') || 90);

export interface FilterContextValue {
  startDate: string;
  endDate: string;
  /** The global Facility filter: one facility ID, or undefined for every facility. */
  facilityId: string | undefined;
  /** The global County filter: a county name, or undefined for every county. */
  county: string | undefined;
  setDateRange: (start: string, end: string) => void;
  setFacilityId: (id: string | undefined) => void;
  /** Sets the county and clears the facility, whose list depends on the county. */
  setCounty: (county: string | undefined) => void;
}

const defaults = getDefaultDateRange(defaultDays);

export const FilterContext = createContext<FilterContextValue>({
  startDate: defaults.startDate,
  endDate: defaults.endDate,
  facilityId: undefined,
  county: undefined,
  setDateRange: () => {},
  setFacilityId: () => {},
  setCounty: () => {},
});

const DAY = /^\d{4}-\d{2}-\d{2}$/;

/** The link's dates when both are days and in order; otherwise null. */
function validLinkRange(start: string | null, end: string | null) {
  if (!start || !end || !DAY.test(start) || !DAY.test(end) || start > end) return null;
  return { startDate: start, endDate: end };
}

export function FilterProvider({ children }: { children: ReactNode }) {
  const [searchParams, setSearchParams] = useSearchParams();

  // A link may carry a cleared or broken date (?startDate=): then the default range is used.
  const linkRange = validLinkRange(searchParams.get('startDate'), searchParams.get('endDate'));
  const [startDate, setStartDate] = useState(linkRange?.startDate ?? defaults.startDate);
  const [endDate, setEndDate] = useState(linkRange?.endDate ?? defaults.endDate);
  const [facilityId, setFacilityIdState] = useState<string | undefined>(
    searchParams.get('facilityId') || undefined,
  );
  // Without an area filter on this deployment, a ?county= in a link is ignored.
  const [county, setCountyState] = useState<string | undefined>(
    (areaFilter() && searchParams.get('county')) || undefined,
  );

  const setDateRange = useCallback(
    (start: string, end: string) => {
      setStartDate(start);
      setEndDate(end);
      setSearchParams((prev) => {
        prev.set('startDate', start);
        prev.set('endDate', end);
        return prev;
      });
    },
    [setSearchParams],
  );

  const setFacilityId = useCallback(
    (id: string | undefined) => {
      setFacilityIdState(id);
      setSearchParams((prev) => {
        if (id) prev.set('facilityId', id);
        else prev.delete('facilityId');
        return prev;
      });
    },
    [setSearchParams],
  );

  const setCounty = useCallback(
    (c: string | undefined) => {
      setCountyState(c);
      setFacilityIdState(undefined);
      setSearchParams((prev) => {
        if (c) prev.set('county', c);
        else prev.delete('county');
        prev.delete('facilityId');
        return prev;
      });
    },
    [setSearchParams],
  );

  return (
    <FilterContext.Provider value={{ startDate, endDate, facilityId, county, setDateRange, setFacilityId, setCounty }}>
      {children}
    </FilterContext.Provider>
  );
}
