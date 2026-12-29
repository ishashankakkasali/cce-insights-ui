import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { act, fireEvent, render, screen, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import FacilityAnalytics from './FacilityAnalytics';
import type { AtRiskHotspot, FacilityRanking } from '../api/types';

// Every facility in the facility table is listed. One has activity in the period, one does not.
const twoFacilities: FacilityRanking[] = [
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
let rankings: FacilityRanking[] = twoFacilities;
let hotspots: AtRiskHotspot[] = [];

function inactiveFacility(index: number): FacilityRanking {
  const number = String(index).padStart(2, '0');
  return {
    rank: 0, facilityId: `FID-${number}`, facilityName: `Dispensary ${number}`, districtName: 'Embu County',
    active: false, totalEnrollments: 0, complianceRate: null, activeDeviations: 0, totalEvents: 0,
    outboundEvents: 0, inboundEvents: 0, patientsFromHIE: 0,
  };
}

// The service pages and searches: the mocks do the same, so each page holds only its rows, and they
// record what the page asked for.
type PageParams = { limit?: number; cursor?: string; search?: string; rankBy?: string; order?: string; protocolDefinitionId?: string };
let rankingCalls: PageParams[] = [];
let hotspotCalls: PageParams[] = [];
function servePage<T extends { facilityId: string; facilityName?: string | null }>(rows: T[], params: PageParams = {}) {
  const query = params.search?.toLowerCase();
  const found = query
    ? rows.filter((r) => (r.facilityName ?? '').toLowerCase().includes(query) || r.facilityId.toLowerCase().includes(query))
    : rows;
  const offset = Number(params.cursor ?? 0);
  const limit = params.limit ?? found.length;
  return { data: found.slice(offset, offset + limit), pagination: { limit, hasMore: offset + limit < found.length, total: found.length } };
}
vi.mock('../hooks/useFacilities', () => ({
  useFacilityRanking: (params: PageParams) => {
    rankingCalls.push(params);
    return { data: servePage(rankings, params), isLoading: false, error: null };
  },
}));
vi.mock('../hooks/useDashboard', () => ({
  useDashboardComplianceSummary: () => ({
    data: { facilities: { trackedFacilities: 2, activeFacilities: 1, above90: 1, between75And90: 0, below75: 0 } },
  }),
}));
vi.mock('../hooks/usePatients', () => ({
  useAtRiskHotspots: (params: PageParams) => {
    hotspotCalls.push(params);
    return { data: servePage(hotspots, params), isLoading: false, error: null };
  },
}));
let protocols: { id: string; title: string; url: string; version: string }[] = [];
vi.mock('../hooks/useLookups', () => ({
  useProtocols: () => ({ data: protocols, isLoading: false }),
  useFacilityLookup: () => ({ data: [] }),
}));

beforeEach(() => {
  rankings = twoFacilities;
  hotspots = [];
  protocols = [];
  rankingCalls = [];
  hotspotCalls = [];
});
afterEach(() => {
  vi.useRealTimers();
});

function hotspot(index: number, extra: Partial<AtRiskHotspot> = {}): AtRiskHotspot {
  const number = String(index).padStart(2, '0');
  return {
    facilityId: `FID-H${number}`, facilityName: `Hotspot ${number}`, districtName: null, totalPatients: 2,
    onTrack: { count: 1, percentage: 50 }, atRisk: { count: 0, percentage: 0 }, nonCompliant: { count: 1, percentage: 50 },
    ...extra,
  };
}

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

  it('asks the API for 15 facilities a page and moves to the rest with Next', () => {
    rankings = Array.from({ length: 20 }, (_, index) => inactiveFacility(index + 1));
    renderPage();
    expect(rankingCalls[rankingCalls.length - 1]).toMatchObject({ limit: 15, cursor: undefined });
    expect(screen.getByText('Page 1 of 2 (20 results)')).toBeInTheDocument();
    expect(screen.getByText('Dispensary 15')).toBeInTheDocument();
    expect(screen.queryByText('Dispensary 16')).not.toBeInTheDocument();

    fireEvent.click(screen.getByText('Next →'));

    expect(rankingCalls[rankingCalls.length - 1]).toMatchObject({ limit: 15, cursor: '15' });
    expect(screen.getByText('Page 2 of 2 (20 results)')).toBeInTheDocument();
    expect(screen.getByText('Dispensary 20')).toBeInTheDocument();
    expect(screen.queryByText('Dispensary 01')).not.toBeInTheDocument();
  });

  it('shows the ID beside the county only for facilities the service says share their name', () => {
    rankings = [
      ...twoFacilities.map((f) => ({ ...f, nameShared: false })),
      { ...inactiveFacility(1), facilityId: 'FID-DUP-1', facilityName: 'Karuri Health Centre', nameShared: true },
      { ...inactiveFacility(2), facilityId: 'FID-DUP-2', facilityName: 'Karuri Health Centre', districtName: 'Kiambu County', nameShared: true },
    ];
    renderPage();
    expect(screen.getByText('Embu County · FID-DUP-1')).toBeInTheDocument();
    expect(screen.getByText('Kiambu County · FID-DUP-2')).toBeInTheDocument();
    // A unique name keeps just its county.
    const unique = screen.getByText('Ena Dispensary').closest('td') as HTMLElement;
    expect(unique.textContent).not.toContain('FID-14-116996-6');
  });

  it('shows each hotspot with the county the hotspots API gives', () => {
    hotspots = [{
      facilityId: 'FID-14-114740-0', facilityName: 'Embu County Referral Hospital', districtName: 'Embu County', totalPatients: 4,
      onTrack: { count: 2, percentage: 50 }, atRisk: { count: 0, percentage: 0 }, nonCompliant: { count: 2, percentage: 50 },
    }];
    renderPage();
    const hotspotsCard = screen.getByText('Non-Compliant Hotspots').closest('div.rounded-xl, div[class*="rounded"]')!.parentElement as HTMLElement;
    const matches = within(hotspotsCard).getAllByText('Embu County Referral Hospital');
    const row = matches[matches.length - 1].closest('td') as HTMLElement;
    expect(row.textContent).toContain('Embu County');
  });

  it('sends the search to the API once typing pauses, and goes back to the first page', () => {
    vi.useFakeTimers();
    rankings = Array.from({ length: 20 }, (_, index) => inactiveFacility(index + 1));
    renderPage();
    fireEvent.click(screen.getByText('Next →'));

    fireEvent.change(screen.getByLabelText('Search Facility'), { target: { value: 'Dispensary 03' } });
    expect(rankingCalls[rankingCalls.length - 1]?.search).toBeUndefined();
    act(() => { vi.advanceTimersByTime(300); });

    expect(rankingCalls[rankingCalls.length - 1]).toMatchObject({ search: 'Dispensary 03', cursor: undefined });
    expect(screen.getByText('Page 1 of 1 (1 results)')).toBeInTheDocument();
    expect(screen.getByText('Dispensary 03')).toBeInTheDocument();
  });

  it('finds a facility by its ID', () => {
    vi.useFakeTimers();
    renderPage();
    fireEvent.change(screen.getByLabelText('Search Facility'), { target: { value: 'fid-14-116996' } });
    act(() => { vi.advanceTimersByTime(300); });

    expect(screen.getByText('Ena Dispensary')).toBeInTheDocument();
    expect(screen.queryByText('Embu County Referral Hospital')).not.toBeInTheDocument();
  });

  it('asks the API for 10 hotspots a page, in the order it gives them', () => {
    hotspots = Array.from({ length: 12 }, (_, index) => hotspot(index + 1));
    renderPage();
    expect(hotspotCalls[hotspotCalls.length - 1]).toMatchObject({ limit: 10, cursor: undefined });
    const hotspotsCard = screen.getByText('Non-Compliant Hotspots').closest('div.rounded-xl, div[class*="rounded"]')!.parentElement as HTMLElement;
    expect(within(hotspotsCard).getByText('Page 1 of 2 (12 results)')).toBeInTheDocument();
    expect(within(hotspotsCard).queryByText('Hotspot 11')).not.toBeInTheDocument();

    fireEvent.click(within(hotspotsCard).getByText('Next →'));

    expect(hotspotCalls[hotspotCalls.length - 1]).toMatchObject({ limit: 10, cursor: '10' });
    expect(within(hotspotsCard).getByText('Hotspot 11')).toBeInTheDocument();
    expect(within(hotspotsCard).queryByText('Hotspot 01')).not.toBeInTheDocument();
  });

  it('shows a hotspot\'s ID only when the service says its name is shared', () => {
    hotspots = [
      hotspot(1, { facilityName: 'Karuri Health Centre', districtName: 'Kiambu County', nameShared: true }),
      hotspot(2, { facilityName: 'Unique Dispensary', nameShared: false }),
    ];
    renderPage();
    expect(screen.getByText('Kiambu County · FID-H01')).toBeInTheDocument();
    const unique = screen.getByText('Unique Dispensary').closest('td') as HTMLElement;
    expect(unique.textContent).not.toContain('FID-H02');
  });

  it('sorts by facility name A to Z, then Z to A, and goes back to best first on leaving it', () => {
    renderPage();
    expect(screen.getByText('Best First')).toBeInTheDocument();
    expect(screen.queryByText('Event Volume')).not.toBeInTheDocument();

    fireEvent.click(screen.getByText('Facility Name'));
    expect(rankingCalls[rankingCalls.length - 1]).toMatchObject({ rankBy: 'facilityName', order: 'asc', cursor: undefined });
    expect(screen.queryByText('Best First')).not.toBeInTheDocument();

    fireEvent.click(screen.getByText('Z → A'));
    expect(rankingCalls[rankingCalls.length - 1]).toMatchObject({ rankBy: 'facilityName', order: 'desc' });

    fireEvent.click(screen.getByText('Deviation Count'));
    expect(rankingCalls[rankingCalls.length - 1]).toMatchObject({ rankBy: 'deviationCount', order: 'desc' });
    expect(screen.getByText('Best First')).toBeInTheDocument();
    expect(screen.queryByText('A → Z')).not.toBeInTheDocument();
  });

  it('sends the protocol and the search to the hotspots too, and takes both back to their first page', () => {
    vi.useFakeTimers();
    protocols = [
      { id: 'P-NCD', title: 'NCD', url: 'http://x/ncd', version: '1' },
      { id: 'P-KE', title: 'Kenya Facility Service', url: 'http://x/ke', version: '1' },
    ];
    hotspots = Array.from({ length: 12 }, (_, index) => hotspot(index + 1));
    renderPage();
    expect(hotspotCalls[hotspotCalls.length - 1]).toMatchObject({ protocolDefinitionId: 'P-NCD' });

    fireEvent.click(within(screen.getByText('Non-Compliant Hotspots').closest('.rounded-xl') as HTMLElement).getByText('Next →'));
    fireEvent.change(screen.getByDisplayValue('NCD (v1)'), { target: { value: 'P-KE' } });
    expect(hotspotCalls[hotspotCalls.length - 1]).toMatchObject({ protocolDefinitionId: 'P-KE', cursor: undefined });

    fireEvent.change(screen.getByLabelText('Search Facility'), { target: { value: 'Hotspot 11' } });
    act(() => { vi.advanceTimersByTime(300); });
    expect(hotspotCalls[hotspotCalls.length - 1]).toMatchObject({ search: 'Hotspot 11', cursor: undefined });
    expect(screen.getByText('Hotspot 11')).toBeInTheDocument();
    expect(screen.queryByText('Hotspot 01')).not.toBeInTheDocument();
  });

  it('says so in each card when the search matches nothing', () => {
    vi.useFakeTimers();
    hotspots = [hotspot(1)];
    renderPage();
    fireEvent.change(screen.getByLabelText('Search Facility'), { target: { value: 'zzz' } });
    act(() => { vi.advanceTimersByTime(300); });

    expect(screen.getAllByText('No facility matches "zzz".')).toHaveLength(2);
  });

  it('keeps the sort in the ranking card: it never reaches the hotspots', () => {
    renderPage();
    const rankingCard = screen.getByText('Facility Ranking').closest('.rounded-xl') as HTMLElement;
    expect(within(rankingCard).getByRole('group', { name: 'Rank by' })).toBeInTheDocument();

    fireEvent.click(within(rankingCard).getByText('Facility Name'));
    expect(rankingCalls[rankingCalls.length - 1]).toMatchObject({ rankBy: 'facilityName' });
    expect(hotspotCalls.every((c) => !('rankBy' in c) && !('order' in c))).toBe(true);
  });
});
