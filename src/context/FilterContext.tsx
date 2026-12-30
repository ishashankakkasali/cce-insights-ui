import { createContext, useState, useCallback, type ReactNode } from 'react';
import { useSearchParams } from 'react-router-dom';
import { getDefaultDateRange } from '../utils/dates';
import { getEnv } from '../env';

const defaultDays = Number(getEnv('VITE_DEFAULT_DATE_RANGE_DAYS') || 90);

export interface FilterContextValue {
  startDate: string;
  endDate: string;
  facilityId: string | undefined;
  district: string | undefined;
  setDateRange: (start: string, end: string) => void;
  setFacilityId: (id: string | undefined) => void;
  setDistrict: (district: string | undefined) => void;
}

const defaults = getDefaultDateRange(defaultDays);

export const FilterContext = createContext<FilterContextValue>({
  startDate: defaults.startDate,
  endDate: defaults.endDate,
  facilityId: undefined,
  district: undefined,
  setDateRange: () => {},
  setFacilityId: () => {},
  setDistrict: () => {},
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
  const [district, setDistrictState] = useState<string | undefined>(
    searchParams.get('district') || undefined,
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

  const setDistrict = useCallback(
    (d: string | undefined) => {
      setDistrictState(d);
      setSearchParams((prev) => {
        if (d) prev.set('district', d);
        else prev.delete('district');
        return prev;
      });
    },
    [setSearchParams],
  );

  return (
    <FilterContext.Provider value={{ startDate, endDate, facilityId, district, setDateRange, setFacilityId, setDistrict }}>
      {children}
    </FilterContext.Provider>
  );
}
