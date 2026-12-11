import { describe, it, expect, vi } from 'vitest';
import { render, screen, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import FacilityAnalytics from './FacilityAnalytics';
import type { FacilityRanking } from '../api/types';

// Every facility in the facility table is listed. One has activity in the period, one does not.
const rankings: FacilityRanking[] = [
  {
    rank: 1, facilityId: 'FID-14-114740-0', facilityName: 'Embu County Referral Hospital',
    districtName: 'Embu County', active: true, totalEnrollments: 4, complianceRate: 92.5,
    activeDeviations: 1, totalEvents: 30, outboundEvents: 2, inboundEvents: 1, patientsFromHIE: 0,
  },
  {
    rank: 0, facilityId: 'FID-14-116996-6', facilityName: 'Ena Dispensary',
    districtName: 'Embu County', active: false, totalEnrollments: 0, complianceRate: null,
    activeDeviations: 0, totalEvents: 0, outboundEvents: 0, inboundEvents: 0, patientsFromHIE: 0,
  },
];

vi.mock('../hooks/useFacilities', () => ({
  useFacilityRanking: () => ({
    data: { data: rankings, pagination: { limit: 1000, next_cursor: null, has_more: false } },
    isLoading: false,
    error: null,
  }),
}));
vi.mock('../hooks/useDashboard', () => ({
  useDashboardComplianceSummary: () => ({
    data: { facilities: { trackedFacilities: 2, activeFacilities: 1, above90: 1, between75And90: 0, below75: 0 } },
  }),
}));
vi.mock('../hooks/usePatients', () => ({
  useAtRiskHotspots: () => ({ data: { data: [] }, isLoading: false, error: null }),
}));
vi.mock('../hooks/useLookups', () => ({
  useProtocols: () => ({ data: [], isLoading: false }),
}));

function renderPage() {
  render(
    <MemoryRouter>
      <FacilityAnalytics />
    </MemoryRouter>,
  );
}

function tileValue(title: string) {
  const tile = screen.getByText(title).closest('div.rounded-xl, div[class*="rounded"]') as HTMLElement;
  return tile.textContent ?? '';
}

describe('FacilityAnalytics — facilities from the facility table', () => {
  it('counts active and inactive facilities separately', () => {
    renderPage();
    expect(tileValue('Total Facilities')).toContain('2');
    expect(tileValue('Active Facilities')).toContain('1');
    expect(tileValue('Inactive Facilities')).toContain('1');
  });

  it('lists an inactive facility unranked, unscored and marked Inactive, with its county', () => {
    renderPage();
    const row = screen.getByText('Ena Dispensary').closest('tr') as HTMLElement;
    expect(within(row).getByText('Inactive')).toBeInTheDocument();
    expect(within(row).getAllByText('—')).toHaveLength(2); // rank and compliance
    expect(within(row).getByText('Embu County')).toBeInTheDocument();
  });

  it('ranks and scores an active facility', () => {
    renderPage();
    const row = screen.getByText('Embu County Referral Hospital').closest('tr') as HTMLElement;
    expect(within(row).getByText('Active')).toBeInTheDocument();
    expect(within(row).getByText('92.5%')).toBeInTheDocument();
    expect(row.querySelector('td')?.textContent).toBe('1'); // rank
  });
});
