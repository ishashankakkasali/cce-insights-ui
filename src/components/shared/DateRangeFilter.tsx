import { useContext, useEffect, useState } from 'react';
import { FilterContext } from '../../context/FilterContext';

const DATE_ONLY = /^\d{4}-\d{2}-\d{2}$/;

/** A YYYY-MM-DD day as shown to people, e.g. 30 Sep 2026. */
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
function formatDay(day: string): string {
  const [year, month, date] = day.split('-');
  return `${Number(date)} ${MONTHS[Number(month) - 1]} ${year}`;
}

/** Why a From/To pair can't be used, or null when it can. */
export function dateRangeProblem(start: string, end: string): string | null {
  if (!DATE_ONLY.test(start) && !DATE_ONLY.test(end)) return 'Choose a From and a To date.';
  if (!DATE_ONLY.test(start)) return 'Choose a From date.';
  if (!DATE_ONLY.test(end)) return 'Choose a To date.';
  if (start > end) return 'The From date must be on or before the To date.';
  return null;
}

/**
 * The From and To dates. What is typed stays here until both dates are set and in order: only
 * then does the range reach the pages. Until then the pages keep the last full range, and a
 * message says what is missing, so no page asks the API with a cleared date.
 */
export function DateRangeFilter() {
  const { startDate, endDate, setDateRange } = useContext(FilterContext);
  const [draftStart, setDraftStart] = useState(startDate);
  const [draftEnd, setDraftEnd] = useState(endDate);

  // The range in use can also change elsewhere (the URL, a link): show it.
  useEffect(() => { setDraftStart(startDate); setDraftEnd(endDate); }, [startDate, endDate]);

  const change = (start: string, end: string) => {
    setDraftStart(start);
    setDraftEnd(end);
    if (!dateRangeProblem(start, end)) setDateRange(start, end);
  };

  const problem = dateRangeProblem(draftStart, draftEnd);
  const inputClass = (invalid: boolean) =>
    `rounded-lg border bg-white px-2.5 py-1.5 text-sm text-gray-700 focus:ring-1 ${invalid
      ? 'border-red-400 focus:border-red-500 focus:ring-red-500'
      : 'border-gray-300 focus:border-blue-500 focus:ring-blue-500'}`;
  const startInvalid = !!problem && (!DATE_ONLY.test(draftStart) || draftStart > draftEnd);
  const endInvalid = !!problem && (!DATE_ONLY.test(draftEnd) || draftStart > draftEnd);

  return (
    <div className="relative flex items-center gap-2">
      <label htmlFor="date-from" className="text-xs font-medium text-blue-100">From</label>
      <input
        id="date-from"
        type="date"
        value={draftStart}
        aria-invalid={startInvalid}
        aria-describedby={problem ? 'date-range-problem' : undefined}
        onChange={(e) => change(e.target.value, draftEnd)}
        className={inputClass(startInvalid)}
      />
      <label htmlFor="date-to" className="text-xs font-medium text-blue-100">To</label>
      <input
        id="date-to"
        type="date"
        value={draftEnd}
        aria-invalid={endInvalid}
        aria-describedby={problem ? 'date-range-problem' : undefined}
        onChange={(e) => change(draftStart, e.target.value)}
        className={inputClass(endInvalid)}
      />
      {problem && (
        <p
          id="date-range-problem"
          role="alert"
          className="absolute right-0 top-full z-30 mt-1 whitespace-nowrap rounded-md border border-red-200 bg-red-50 px-2.5 py-1 text-xs text-red-700 shadow-sm"
        >
          {problem} Showing {formatDay(startDate)} – {formatDay(endDate)} until then.
        </p>
      )}
    </div>
  );
}
