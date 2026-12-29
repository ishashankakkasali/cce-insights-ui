import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { fireEvent, render, screen, within } from '@testing-library/react';
import { MemoryRouter, useLocation } from 'react-router-dom';
import { FilterProvider } from '../../context/FilterContext';
import { useGlobalFilters } from '../../hooks/useGlobalFilters';
import { CountyFilter } from './CountyFilter';
import { FacilityFilter } from './FacilityFilter';
import type { FacilityLookup } from '../../api/types';

// Two facilities share a name; one has no county.
const facilities: FacilityLookup[] = [
  { id: 'FID-1', name: 'Balambala Hospital', county: 'Garissa County' },
  { id: 'KE-2', name: 'Balambala Hospital', county: 'Garissa County' },
  { id: 'FID-3', name: 'Embu Referral', county: 'Embu County' },
  { id: 'FID-4', name: 'Iftin Dispensary' },
];

vi.mock('../../hooks/useLookups', () => ({
  useFacilityLookup: () => ({ data: facilities, isLoading: false }),
  useCounties: () => ({ data: ['Embu County', 'Garissa County'] }),
}));

/** What the pages would send: the global filters, and the URL they are kept in. */
function Scope() {
  const { facilityId, county } = useGlobalFilters();
  const { search } = useLocation();
  return <output data-testid="scope">{`${facilityId ?? '-'}|${county ?? '-'}|${search}`}</output>;
}

function renderFilters(url = '/') {
  render(
    <MemoryRouter initialEntries={[url]}>
      <FilterProvider>
        <CountyFilter />
        <FacilityFilter />
        <Scope />
      </FilterProvider>
    </MemoryRouter>,
  );
}

const scope = () => screen.getByTestId('scope').textContent;
const openFacilities = () => fireEvent.click(screen.getByLabelText('Facility'));
const openCounties = () => fireEvent.click(screen.getByLabelText('County'));
const listed = (name = 'Facility') =>
  within(screen.getByRole('listbox', { name })).getAllByRole('button').map((b) => b.textContent);
const chooseCounty = (county: string) => {
  openCounties();
  fireEvent.click(within(screen.getByRole('listbox', { name: 'County' })).getByText(county));
};

// Kenya's deployment names its area filter County (VITE_AREA_FILTER_LABEL).
beforeEach(() => { window._env_ = { VITE_AREA_FILTER_LABEL: 'County' }; });
afterEach(() => { delete window._env_; });

describe('global County and Facility filters', () => {
  it('lists every facility, the ID beneath a shared name, and searches name or ID', () => {
    renderFilters();
    openFacilities();
    expect(listed()).toEqual([
      'All facilities', 'Balambala HospitalFID-1', 'Balambala HospitalKE-2', 'Embu Referral', 'Iftin Dispensary',
    ]);

    fireEvent.change(screen.getByLabelText('Search facility name or ID'), { target: { value: 'ke-2' } });
    expect(listed()).toEqual(['Balambala HospitalKE-2']);

    fireEvent.change(screen.getByLabelText('Search facility name or ID'), { target: { value: 'nowhere' } });
    expect(screen.getByText('No match')).toBeInTheDocument();
  });

  it('choosing a facility scopes to its ID, keeps it in the URL and labels a shared name with the ID', () => {
    renderFilters();
    openFacilities();
    fireEvent.click(screen.getByText('KE-2'));

    expect(scope()).toBe('KE-2|-|?facilityId=KE-2');
    expect(screen.getByLabelText('Facility')).toHaveTextContent('Balambala Hospital (KE-2)');
    expect(screen.queryByRole('listbox')).not.toBeInTheDocument();
  });

  it('a county narrows the facility list, and changing it clears the facility', () => {
    renderFilters('/?facilityId=FID-3');
    expect(scope()).toBe('FID-3|-|?facilityId=FID-3');

    chooseCounty('Garissa County');
    expect(scope()).toBe('-|Garissa County|?county=Garissa+County');
    expect(screen.getByLabelText('County')).toHaveTextContent('Garissa County');

    openFacilities();
    expect(listed()).toEqual(['All facilities in Garissa County', 'Balambala HospitalFID-1', 'Balambala HospitalKE-2']);

    chooseCounty('All counties');
    expect(scope()).toBe('-|-|');
  });

  it('the county list is searchable', () => {
    renderFilters();
    openCounties();
    expect(listed('County')).toEqual(['All counties', 'Embu County', 'Garissa County', 'No county']);

    fireEvent.change(screen.getByLabelText('Search county'), { target: { value: 'gari' } });
    expect(listed('County')).toEqual(['Garissa County']);
  });

  it('No county keeps the facilities without one', () => {
    renderFilters();
    chooseCounty('No county');

    expect(scope()).toBe('-|__none__|?county=__none__');
    expect(screen.getByLabelText('County')).toHaveTextContent('No county');
    openFacilities();
    expect(listed()).toEqual(['All facilities with no county', 'Iftin Dispensary']);
  });

  it('All facilities clears the facility and keeps the county', () => {
    renderFilters('/?county=Garissa+County&facilityId=FID-1');
    openFacilities();
    fireEvent.click(screen.getByText('All facilities in Garissa County'));

    expect(scope()).toBe('-|Garissa County|?county=Garissa+County');
  });
});

describe('the area filter follows VITE_AREA_FILTER_LABEL', () => {
  it('without a label there is no area filter, and a ?county= in a link is ignored', () => {
    window._env_ = { VITE_AREA_FILTER_LABEL: '' };
    renderFilters('/?county=Garissa+County');

    expect(screen.queryByLabelText('County')).not.toBeInTheDocument();
    expect(scope()).toBe('-|-|?county=Garissa+County');
    openFacilities();
    expect(listed()).toEqual([
      'All facilities', 'Balambala HospitalFID-1', 'Balambala HospitalKE-2', 'Embu Referral', 'Iftin Dispensary',
    ]);
  });

  it('names it as the deployment does: District, districts, No district', () => {
    window._env_ = { VITE_AREA_FILTER_LABEL: 'District' };
    renderFilters();
    fireEvent.click(screen.getByLabelText('District'));
    const districts = within(screen.getByRole('listbox', { name: 'District' }));
    expect(districts.getAllByRole('button').map((b) => b.textContent))
      .toEqual(['All districts', 'Embu County', 'Garissa County', 'No district']);
    expect(screen.getByLabelText('Search district')).toBeInTheDocument();

    fireEvent.click(districts.getByText('No district'));
    openFacilities();
    expect(listed()).toEqual(['All facilities with no district', 'Iftin Dispensary']);
  });
});
