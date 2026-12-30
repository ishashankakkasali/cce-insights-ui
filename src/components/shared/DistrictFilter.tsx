import { useContext } from 'react';
import { FilterContext } from '../../context/FilterContext';
import { useDistricts } from '../../hooks/useLookups';
import { SearchableSelect } from './SearchableSelect';

/**
 * Global District filter (header, next to the date range): a searchable list of the districts.
 * Scopes every page to the selected district's facilities, alongside the date range.
 * "All Districts" clears it.
 */
export function DistrictFilter() {
  const { district, setDistrict } = useContext(FilterContext);
  const districts = useDistricts();

  return (
    <SearchableSelect
      label="District"
      value={district}
      options={(districts.data ?? []).map((d) => ({ value: d, label: d }))}
      onChange={setDistrict}
      allLabel="All Districts"
      searchPlaceholder="Search district"
      isLoading={districts.isLoading}
      widthClass="w-48"
      labelClass="text-xs font-medium text-blue-100"
    />
  );
}
