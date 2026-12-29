import { useContext, useEffect, useMemo } from 'react';
import { FilterContext } from '../../context/FilterContext';
import { useFacilityLookup } from '../../hooks/useLookups';
import { findDuplicateFacilityNames, getFacilityLabel } from '../../utils/facilityDisplay';
import { SearchableSelect } from './SearchableSelect';

/**
 * Global Facility filter (header, next to District): a searchable list (name or ID). Scopes every
 * page to the selected facility, alongside the district and date range. "All Facilities" clears it.
 *
 * Options are constrained to the selected District (mirrors the per-page pickers this replaced,
 * e.g. Deviations'/Compliance Overview's old `!district || f.district === district` filter) — a
 * facility outside the selected district would otherwise be selectable, making every other page's
 * combined district+facility query silently empty. If the district changes and the currently
 * selected facility no longer belongs to it, the facility selection resets to "All Facilities".
 */
export function FacilityFilter() {
  const { facilityId, setFacilityId, district } = useContext(FilterContext);
  const facilities = useFacilityLookup();

  const facilityOptions = useMemo(
    () => (facilities.data ?? []).filter((f) => !district || f.district === district),
    [facilities.data, district],
  );

  // Disambiguate facilities that share a display name (e.g. two "NCD Upazila" with different ids) —
  // same convention as the Facility Ranking table / Deviations page.
  const duplicateNames = useMemo(
    () => findDuplicateFacilityNames(facilityOptions.map((f) => ({ facilityId: f.id, facilityName: f.name }))),
    [facilityOptions],
  );

  useEffect(() => {
    if (facilityId && facilityOptions.length > 0 && !facilityOptions.some((f) => f.id === facilityId)) {
      setFacilityId(undefined);
    }
  }, [district, facilityId, facilityOptions, setFacilityId]);

  return (
    <SearchableSelect
      label="Facility"
      value={facilityId}
      options={facilityOptions.map((f) => {
        const name = getFacilityLabel({ facilityId: f.id, facilityName: f.name });
        // A name more than one facility carries shows its ID, as in the Facility Ranking table
        return { value: f.id, label: name, detail: duplicateNames.has(name) ? f.id : undefined };
      })}
      onChange={setFacilityId}
      allLabel="All Facilities"
      searchPlaceholder="Search facility name or ID"
      isLoading={facilities.isLoading}
      widthClass="w-48"
      labelClass="text-xs font-medium text-blue-100"
    />
  );
}
