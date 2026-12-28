import { describe, it, expect, vi, beforeEach } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import PractitionerAnalytics from './PractitionerAnalytics';
import type { PractitionerRanking } from '../api/types';

// Two practitioners share a name; the service sends them in the order asked for.
const practitioners: PractitionerRanking[] = [
  {
    rank: 2, practitionerRef: 'Practitioner/PUID-1', practitionerName: 'OMAR ISMAIL', facilityId: 'FID-1',
    facilityName: 'Balambala Hospital', totalPatients: 2, complianceRate: 80, totalSteps: 10, completedSteps: 8,
    activeDeviations: 0, totalEvents: 4,
  },
  {
    rank: 1, practitionerRef: 'Practitioner/KE-2', practitionerName: 'OMAR ISMAIL', facilityId: 'FID-1',
    facilityName: 'Balambala Hospital', totalPatients: 3, complianceRate: 90, totalSteps: 10, completedSteps: 9,
    activeDeviations: 0, totalEvents: 5,
  },
];

type RankingParams = { rankBy?: string; order?: string; limit?: number };
let rankingCalls: RankingParams[] = [];
vi.mock('../hooks/usePractitioners', () => ({
  usePractitionerRanking: (params: RankingParams) => {
    rankingCalls.push(params);
    return { data: practitioners, isLoading: false, error: null };
  },
}));
vi.mock('../hooks/useDashboard', () => ({
  useDashboardComplianceSummary: () => ({ data: { practitioners: { trackedPractitioners: 2 } } }),
}));
vi.mock('../hooks/useLookups', () => ({
  useProtocols: () => ({ data: [], isLoading: false }),
  useFacilityLookup: () => ({ data: [] }),
}));

beforeEach(() => {
  rankingCalls = [];
});

function renderPage() {
  render(
    <MemoryRouter>
      <PractitionerAnalytics />
    </MemoryRouter>,
  );
}

describe('PractitionerAnalytics — sorting by name', () => {
  it('asks for name order A to Z, then Z to A, and goes back to highest first on leaving it', () => {
    renderPage();
    expect(rankingCalls[rankingCalls.length - 1]).toMatchObject({ rankBy: 'complianceRate', order: 'desc', limit: 1000 });

    fireEvent.click(screen.getByText('Practitioner Name'));
    expect(rankingCalls[rankingCalls.length - 1]).toMatchObject({ rankBy: 'practitionerName', order: 'asc' });
    expect(screen.queryByText('Highest First')).not.toBeInTheDocument();

    fireEvent.click(screen.getByText('Z → A'));
    expect(rankingCalls[rankingCalls.length - 1]).toMatchObject({ rankBy: 'practitionerName', order: 'desc' });

    fireEvent.click(screen.getByText('Patients Served'));
    expect(rankingCalls[rankingCalls.length - 1]).toMatchObject({ rankBy: 'totalPatients', order: 'desc' });
    expect(screen.getByText('Highest First')).toBeInTheDocument();
  });

  it('keeps the rank and shows the ID of each practitioner that shares a name', () => {
    renderPage();
    const rows = screen.getAllByText('OMAR ISMAIL').map((name) => name.closest('tr') as HTMLElement);
    expect(rows.map((row) => row.querySelector('td')?.textContent)).toEqual(['2', '1']);
    expect(screen.getByText('PUID-1')).toBeInTheDocument();
    expect(screen.getByText('KE-2')).toBeInTheDocument();
  });
});
