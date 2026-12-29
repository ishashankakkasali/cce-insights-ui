import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent, within } from '@testing-library/react';
import { FacilityFilter } from './FacilityFilter';
import { FilterContext, type FilterContextValue } from '../../context/FilterContext';
import type { FacilityLookup } from '../../api/types';

const facilities: FacilityLookup[] = [
  { id: '11', name: 'Aditmari UHC', district: 'Kigali (Demo)' },
  { id: '1302', name: 'NCD Upazila', district: 'Gasabo' },
  { id: '9302', name: 'NCD Upazila', district: 'Kicukiro' },
];

vi.mock('../../hooks/useLookups', () => ({
  useFacilityLookup: () => ({ data: facilities }),
}));

function renderWithContext(overrides: Partial<FilterContextValue> = {}) {
  const setFacilityId = vi.fn();
  const value: FilterContextValue = {
    startDate: '2026-01-01',
    endDate: '2026-07-01',
    facilityId: undefined,
    district: undefined,
    setDateRange: vi.fn(),
    setFacilityId,
    setDistrict: vi.fn(),
    ...overrides,
  };
  render(
    <FilterContext.Provider value={value}>
      <FacilityFilter />
    </FilterContext.Provider>,
  );
  return { setFacilityId };
}

const open = () => fireEvent.click(screen.getByLabelText('Facility'));
const listed = () =>
  within(screen.getByRole('listbox', { name: 'Facility' })).getAllByRole('button').map((b) => b.textContent);
const choose = (text: string) =>
  fireEvent.click(within(screen.getByRole('listbox', { name: 'Facility' })).getByText(text));

describe('FacilityFilter', () => {
  it('lists All Facilities plus every facility when no district is selected', () => {
    renderWithContext();
    open();
    expect(listed()).toEqual(['All Facilities', 'Aditmari UHC', 'NCD Upazila1302', 'NCD Upazila9302']);
  });

  it('selecting a facility calls setFacilityId with that id', () => {
    const { setFacilityId } = renderWithContext();
    open();
    choose('Aditmari UHC');
    expect(setFacilityId).toHaveBeenCalledWith('11');
  });

  it('selecting "All Facilities" clears the filter (undefined)', () => {
    const { setFacilityId } = renderWithContext({ facilityId: '11' });
    expect(screen.getByLabelText('Facility')).toHaveTextContent('Aditmari UHC');
    open();
    choose('All Facilities');
    expect(setFacilityId).toHaveBeenCalledWith(undefined);
  });

  it('searches by name or ID', () => {
    renderWithContext();
    open();
    fireEvent.change(screen.getByLabelText('Search facility name or ID'), { target: { value: '9302' } });
    expect(listed()).toEqual(['NCD Upazila9302']);
    fireEvent.change(screen.getByLabelText('Search facility name or ID'), { target: { value: 'aditmari' } });
    expect(listed()).toEqual(['Aditmari UHC']);
  });

  it('constrains options to the selected district', () => {
    renderWithContext({ district: 'Gasabo' });
    open();
    // Only the Gasabo facility (NCD Upazila / 1302) should be selectable, not Kigali's or Kicukiro's.
    expect(listed()).toEqual(['All Facilities', 'NCD Upazila']);
  });

  it('disambiguates same-name facilities across districts with the facility id', () => {
    renderWithContext({ facilityId: '9302' });
    // Both "NCD Upazila" facilities share a name in scope, so each shows its id.
    expect(screen.getByLabelText('Facility')).toHaveTextContent('NCD Upazila (9302)');
  });

  it('resets the facility selection when the district changes and it no longer belongs', () => {
    const { setFacilityId } = renderWithContext({ facilityId: '1302', district: 'Kicukiro' });
    // Facility 1302 belongs to Gasabo, not Kicukiro — the mismatch should trigger an auto-reset.
    expect(setFacilityId).toHaveBeenCalledWith(undefined);
  });
});
