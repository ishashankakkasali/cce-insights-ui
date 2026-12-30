import { describe, it, expect } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { useContext } from 'react';
import { FilterContext, FilterProvider } from '../../context/FilterContext';
import { DateRangeFilter, dateRangeProblem } from './DateRangeFilter';

/** The range the pages would use. */
function Range() {
  const { startDate, endDate } = useContext(FilterContext);
  return <output data-testid="range">{`${startDate}|${endDate}`}</output>;
}

function renderFilter(url = '/?startDate=2026-09-30&endDate=2026-12-29') {
  render(
    <MemoryRouter initialEntries={[url]}>
      <FilterProvider>
        <DateRangeFilter />
        <Range />
      </FilterProvider>
    </MemoryRouter>,
  );
}

const range = () => screen.getByTestId('range').textContent;
const from = () => screen.getByLabelText('From');
const to = () => screen.getByLabelText('To');

describe('DateRangeFilter', () => {
  it('keeps the last full range and says so when the From date is cleared', () => {
    renderFilter();

    fireEvent.change(from(), { target: { value: '' } });

    expect(range()).toBe('2026-09-30|2026-12-29');
    expect(screen.getByRole('alert')).toHaveTextContent('Choose a From date. Showing 30 Sep 2026 – 29 Dec 2026 until then.');
    expect(from()).toHaveAttribute('aria-invalid', 'true');
    expect(to()).toHaveAttribute('aria-invalid', 'false');
  });

  it('uses the new range and drops the message once both dates are set again', () => {
    renderFilter();

    fireEvent.change(to(), { target: { value: '' } });
    expect(screen.getByRole('alert')).toHaveTextContent('Choose a To date.');
    fireEvent.change(to(), { target: { value: '2026-11-30' } });

    expect(range()).toBe('2026-09-30|2026-11-30');
    expect(screen.queryByRole('alert')).toBeNull();
  });

  it('does not use a range whose From is after its To', () => {
    renderFilter();

    fireEvent.change(from(), { target: { value: '2027-01-15' } });

    expect(range()).toBe('2026-09-30|2026-12-29');
    expect(screen.getByRole('alert')).toHaveTextContent('The From date must be on or before the To date.');
  });

  it('falls back to the default range when a link carries a cleared date', () => {
    renderFilter('/?startDate=&endDate=2026-12-29');

    expect(range()!.split('|').every((d) => /^\d{4}-\d{2}-\d{2}$/.test(d))).toBe(true);
    expect(screen.queryByRole('alert')).toBeNull();
  });

  it('names what is missing', () => {
    expect(dateRangeProblem('', '')).toBe('Choose a From and a To date.');
    expect(dateRangeProblem('2026-01-01', '2026-01-01')).toBeNull();
  });
});
