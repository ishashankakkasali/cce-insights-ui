import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent, within } from '@testing-library/react';
import { DistrictFilter } from './DistrictFilter';
import { FilterContext, type FilterContextValue } from '../../context/FilterContext';

// Stub the districts lookup so the dropdown has options without a network/react-query layer.
vi.mock('../../hooks/useLookups', () => ({
  useDistricts: () => ({ data: ['Gasabo', 'Kicukiro'] }),
}));

function renderWithContext(overrides: Partial<FilterContextValue> = {}) {
  const setDistrict = vi.fn();
  const value: FilterContextValue = {
    startDate: '2026-01-01',
    endDate: '2026-07-01',
    facilityId: undefined,
    district: undefined,
    setDateRange: vi.fn(),
    setFacilityId: vi.fn(),
    setDistrict,
    ...overrides,
  };
  render(
    <FilterContext.Provider value={value}>
      <DistrictFilter />
    </FilterContext.Provider>,
  );
  return { setDistrict };
}

const open = () => fireEvent.click(screen.getByLabelText('District'));
const list = () => within(screen.getByRole('listbox', { name: 'District' }));

describe('DistrictFilter', () => {
  it('lists All Districts plus every district', () => {
    renderWithContext();
    open();
    expect(list().getAllByRole('button').map((b) => b.textContent)).toEqual(['All Districts', 'Gasabo', 'Kicukiro']);
  });

  it('selecting a district calls setDistrict with that value', () => {
    const { setDistrict } = renderWithContext();
    open();
    fireEvent.click(list().getByText('Gasabo'));
    expect(setDistrict).toHaveBeenCalledWith('Gasabo');
  });

  it('selecting "All Districts" clears the filter (undefined)', () => {
    const { setDistrict } = renderWithContext({ district: 'Gasabo' });
    expect(screen.getByLabelText('District')).toHaveTextContent('Gasabo');
    open();
    fireEvent.click(list().getByText('All Districts'));
    expect(setDistrict).toHaveBeenCalledWith(undefined);
  });

  it('is searchable', () => {
    renderWithContext();
    open();
    fireEvent.change(screen.getByLabelText('Search district'), { target: { value: 'kicu' } });
    expect(list().getAllByRole('button').map((b) => b.textContent)).toEqual(['Kicukiro']);
  });
});
