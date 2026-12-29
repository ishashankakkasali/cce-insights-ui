import { useContext, useMemo } from 'react';
import { FilterContext, NO_COUNTY } from '../../context/FilterContext';
import { useFacilityLookup } from '../../hooks/useLookups';
import { SearchableSelect } from './SearchableSelect';
import { areaFilter } from '../../utils/areaFilter';

const nameKey = (name: string) => name.trim().toLowerCase();

/**
 * Global Facility filter (header, next to County and the dates). A searchable list of the
 * facilities that have sent events, narrowed to the chosen county; a name that more than one
 * facility carries shows its ID beneath it. Choosing one scopes every page to that facility ID.
 */
export function FacilityFilter() {
  const { facilityId, county, setFacilityId } = useContext(FilterContext);
  const facilities = useFacilityLookup();

  const options = useMemo(() => {
    const all = facilities.data ?? [];
    const counts = new Map<string, number>();
    all.forEach((f) => counts.set(nameKey(f.name), (counts.get(nameKey(f.name)) ?? 0) + 1));
    // A facility named by its own ID never counts as sharing a name.
    const shared = (name: string, id: string) => name !== id && (counts.get(nameKey(name)) ?? 0) > 1;
    // The chosen facility stays listed (and named on the button) even outside the county.
    const inCounty = (f: (typeof all)[number]) =>
      county === NO_COUNTY ? !f.county : !!f.county && nameKey(f.county) === nameKey(county ?? '');
    return all
      .filter((f) => !county || f.id === facilityId || inCounty(f))
      .map((f) => ({ value: f.id, label: f.name, detail: shared(f.name, f.id) ? f.id : undefined }));
  }, [facilities.data, county, facilityId]);

  return (
    <SearchableSelect
      label="Facility"
      value={facilityId}
      options={options}
      onChange={setFacilityId}
      allLabel={!county ? 'All facilities' : county === NO_COUNTY ? `All facilities with no ${areaFilter()?.one ?? 'county'}` : `All facilities in ${county}`}
      searchPlaceholder="Search facility name or ID"
      isLoading={facilities.isLoading}
      widthClass="w-56"
    />
  );
}
