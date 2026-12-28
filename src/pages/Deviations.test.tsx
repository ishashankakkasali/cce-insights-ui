import { describe, it, expect, vi, beforeEach } from 'vitest';
import { fireEvent, render, screen, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import Deviations from './Deviations';
import type { DeviationByAction } from '../api/types';

let steps: DeviationByAction[] = [];

function step(index: number): DeviationByAction {
  const number = String(index).padStart(2, '0');
  return {
    actionId: `step-${number}`, protocolDefinitionId: 'p1', protocolCanonical: 'http://example.org/p1',
    totalDeviations: 100 - index, overdueCount: 1, missedCount: 1, orderViolationCount: 0, affectedPatients: 1,
  };
}

vi.mock('../hooks/useDeviations', () => ({
  useIntelligenceSummary: () => ({ data: undefined, isLoading: false, error: null }),
  useDeviationTrends: () => ({ data: undefined, isLoading: false }),
  useDeviationsByAction: () => ({ data: steps, isLoading: false, error: null }),
}));
vi.mock('../hooks/useProtocols', () => ({
  useActionOrder: () => ({ data: [] }),
}));
vi.mock('../hooks/useLookups', () => ({
  useProtocols: () => ({ data: [], isLoading: false }),
  useFacilityLookup: () => ({ data: [] }),
}));
vi.mock('../api/deviations', () => ({
  getDeviations: () => Promise.resolve({ data: [], pagination: { limit: 20, hasMore: false, total: 0 } }),
}));

beforeEach(() => {
  steps = [];
});

function renderPage() {
  render(
    <QueryClientProvider client={new QueryClient()}>
      <MemoryRouter>
        <Deviations />
      </MemoryRouter>
    </QueryClientProvider>,
  );
  return screen.getByText('Most Deviated Steps').closest('div.rounded-xl, div[class*="rounded"]')!.parentElement as HTMLElement;
}

describe('Deviations — Most Deviated Steps', () => {
  it('shows 10 steps a page, most deviated first, and moves to the rest with Next', () => {
    steps = Array.from({ length: 23 }, (_, index) => step(index + 1));
    const card = renderPage();
    expect(within(card).getByText('Page 1 of 3 (23 steps)')).toBeInTheDocument();
    expect(within(card).getByText('step-10')).toBeInTheDocument();
    expect(within(card).queryByText('step-11')).not.toBeInTheDocument();

    fireEvent.click(within(card).getByText('Next →'));
    fireEvent.click(within(card).getByText('Next →'));

    expect(within(card).getByText('Page 3 of 3 (23 steps)')).toBeInTheDocument();
    expect(within(card).getByText('step-23')).toBeInTheDocument();
    expect(within(card).queryByText('Next →')).not.toBeInTheDocument();

    fireEvent.click(within(card).getByText('⟪ First'));
    expect(within(card).getByText('step-01')).toBeInTheDocument();
  });

  it('shows no paging for 10 steps or fewer', () => {
    steps = Array.from({ length: 5 }, (_, index) => step(index + 1));
    const card = renderPage();
    expect(within(card).getAllByRole('row')).toHaveLength(6); // the header and five steps
    expect(within(card).queryByText(/^Page /)).not.toBeInTheDocument();
  });
});
