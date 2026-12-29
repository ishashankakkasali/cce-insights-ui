import { useContext, useMemo } from 'react';
import { FilterContext, NO_COUNTY } from '../../context/FilterContext';
import { useCounties, useFacilityLookup } from '../../hooks/useLookups';
import { SearchableSelect } from './SearchableSelect';
import { areaFilter } from '../../utils/areaFilter';

/**
 * Global County filter (header, before Facility): a searchable list of the counties. Scopes every
 * page to the chosen county's facilities and narrows the Facility filter's list to them; changing
 * it clears the facility. "No county" keeps the facilities without one, and is offered when any
 * facility has none. Hidden when no facility has a county, and on a deployment without an area
 * filter (VITE_AREA_FILTER_LABEL empty), where it is also named: County, District... (see areaFilter).
 */
export function CountyFilter() {
  const { county, setCounty } = useContext(FilterContext);
  const area = areaFilter();
  const counties = useCounties(!!area);
  const facilities = useFacilityLookup();
  const anyWithoutCounty = (facilities.data ?? []).some((f) => !f.county);

  const options = useMemo(() => {
    const names = counties.data ?? [];
    // A county from the URL that the list no longer has still shows as chosen.
    const all = county && county !== NO_COUNTY && !names.includes(county) ? [county, ...names] : names;
    const list = all.map((c) => ({ value: c, label: c }));
    if (anyWithoutCounty || county === NO_COUNTY) list.push({ value: NO_COUNTY, label: `No ${area?.one ?? 'county'}` });
    return list;
  }, [counties.data, county, anyWithoutCounty, area?.one]);

  if (!area || (!county && !counties.data?.length)) return null;

  return (
    <SearchableSelect
      label={area.label}
      value={county}
      options={options}
      onChange={setCounty}
      allLabel={`All ${area.many}`}
      searchPlaceholder={`Search ${area.one}`}
      isLoading={counties.isLoading}
      widthClass="w-44"
    />
  );
}
