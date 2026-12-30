import { useState, useMemo } from 'react';
import { PageHeader } from '../components/shared/PageHeader';
import { MetricCard } from '../components/shared/MetricCard';
import { ProtocolFilter } from '../components/shared/ProtocolFilter';
import { Card } from '../components/shared/Card';
import { LoadingSpinner } from '../components/shared/LoadingSpinner';
import { ErrorAlert } from '../components/shared/ErrorAlert';
import { usePractitionerRanking } from '../hooks/usePractitioners';
import { useIsDuplicateFacilityName } from '../hooks/useFacilityNames';
import { FacilityName } from '../components/shared/FacilityName';
import { useDashboardComplianceSummary } from '../hooks/useDashboard';
import { formatNumber, formatPercentage } from '../utils/formatters';
import { hasSharedName, practitionerId, practitionerLabel, sharedPractitionerNames } from '../utils/practitioners';
import type { PractitionerRankBy, SortOrder } from '../api/types';
import { HeaderWithInfo } from '../components/shared/InfoTip';
import { METRIC_DEFINITIONS, COLUMN_INFO } from '../utils/metricDefinitions';
import { useResetOnScopeChange } from '../hooks/useResetOnScopeChange';

const RANK_OPTIONS: { value: PractitionerRankBy; label: string }[] = [
  { value: 'complianceRate', label: 'Step Compliance' },
  { value: 'totalPatients', label: 'Patients Served' },
  { value: 'practitionerName', label: 'Practitioner Name' },
];

// The ranking is searched and paged here, so ask for every practitioner, not the API's default
// page; the service ranks them all and only then cuts at the limit.
const PRACTITIONER_RANKING_LIMIT = 1000;

const ORDER_OPTIONS: { value: SortOrder; label: string }[] = [
  { value: 'desc', label: 'Highest First' },
  { value: 'asc', label: 'Lowest First' },
];

// The order buttons while sorted by name: same values, A to Z first
const NAME_ORDER_OPTIONS: { value: SortOrder; label: string }[] = [
  { value: 'asc', label: 'A → Z' },
  { value: 'desc', label: 'Z → A' },
];

export default function PractitionerAnalytics() {
  const [protocolId, setProtocolId] = useState('');
  const [rankBy, setRankBy] = useState<PractitionerRankBy>('complianceRate');
  const [order, setOrder] = useState<SortOrder>('desc');
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  // A new facility or county is a new list: back to its first page.
  useResetOnScopeChange(() => setPage(1));
  const PAGE_SIZE = 15;

  const ranking = usePractitionerRanking({ rankBy, order, limit: PRACTITIONER_RANKING_LIMIT, protocolDefinitionId: protocolId || undefined });
  const isDuplicateName = useIsDuplicateFacilityName(ranking.data);
  // Names more than one practitioner ID carries: those rows show the ID under the name.
  const sharedNames = useMemo(() => sharedPractitionerNames(ranking.data), [ranking.data]);
  const complianceSummary = useDashboardComplianceSummary();
  const practitionerMetrics = complianceSummary.data?.practitioners;

  const filtered = useMemo(() => {
    if (!ranking.data) return [];
    if (!search) return ranking.data;
    const q = search.toLowerCase();
    return ranking.data.filter((p) => {
      return (p.practitionerName ?? '').toLowerCase().includes(q)
        || practitionerId(p.practitionerRef).toLowerCase().includes(q);
    });
  }, [ranking.data, search]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const paginated = filtered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  return (
    <>
      <PageHeader title="Practitioner Analytics" description="Practitioner leaderboard ranked by compliance performance" />

      {/* Metric Tiles */}
      <div className="mb-6 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <MetricCard
          title="Tracked Practitioners"
          description="Total practitioners involved in patient care."
          value={formatNumber(practitionerMetrics?.trackedPractitioners ?? 0)}
        />
        <MetricCard
          title="> 90% Step Compliance"
          description={METRIC_DEFINITIONS.practitionerStepComplianceBand('above 90%')}
          value={formatNumber(practitionerMetrics?.above90 ?? 0)}
          denomination={formatNumber(practitionerMetrics?.scoredPractitioners ?? 0)}
          bgColor="bg-green-50"
        />
        <MetricCard
          title="75–90% Step Compliance"
          description={METRIC_DEFINITIONS.practitionerStepComplianceBand('between 75% and 90%')}
          value={formatNumber(practitionerMetrics?.between75And90 ?? 0)}
          denomination={formatNumber(practitionerMetrics?.scoredPractitioners ?? 0)}
          bgColor="bg-amber-50"
        />
        <MetricCard
          title="< 75% Step Compliance"
          description={METRIC_DEFINITIONS.practitionerStepComplianceBand('below 75%')}
          value={formatNumber(practitionerMetrics?.below75 ?? 0)}
          denomination={formatNumber(practitionerMetrics?.scoredPractitioners ?? 0)}
          bgColor="bg-red-50"
        />
      </div>

      <div className="mb-4 flex flex-wrap items-end gap-4">
        <div>
          <label className="mb-1 block text-xs font-medium text-gray-500">Protocol</label>
          <ProtocolFilter value={protocolId} onChange={(v) => { setProtocolId(v); setPage(1); }} />
        </div>
        <div className="flex gap-2 items-end">
          {RANK_OPTIONS.map((opt) => (
            <button
              key={opt.value}
              onClick={() => {
                // Moving to or from name order starts it the natural way: A to Z, or highest first
                if ((opt.value === 'practitionerName') !== (rankBy === 'practitionerName')) {
                  setOrder(opt.value === 'practitionerName' ? 'asc' : 'desc');
                }
                setRankBy(opt.value);
                setPage(1);
              }}
              className={`rounded-full px-3 py-1.5 text-xs font-medium transition-colors ${
                rankBy === opt.value ? 'bg-blue-600 text-white' : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>
        <div className="flex gap-2 items-end">
          {(rankBy === 'practitionerName' ? NAME_ORDER_OPTIONS : ORDER_OPTIONS).map((opt) => (
            <button
              key={opt.value}
              onClick={() => { setOrder(opt.value); setPage(1); }}
              className={`rounded-full px-3 py-1.5 text-xs font-medium transition-colors ${
                order === opt.value ? 'bg-blue-600 text-white' : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>
        <div className="flex-1" />
        <div>
          <label className="mb-1 block text-xs font-medium text-gray-500">Search Practitioner</label>
          <input
            type="text"
            placeholder="Name or ID..."
            value={search}
            onChange={(e) => { setSearch(e.target.value); setPage(1); }}
            className="w-56 rounded-lg border border-gray-300 bg-white px-3 py-1.5 text-sm placeholder-gray-400 focus:border-blue-500 focus:ring-1 focus:ring-blue-500"
          />
        </div>
      </div>

      <Card title="Practitioner Ranking">
        {ranking.isLoading ? <LoadingSpinner /> : ranking.error ? <ErrorAlert error={ranking.error} /> : ranking.data ? (
          <>
            {/* Full table */}
            <div className="overflow-x-auto">
              <table className="min-w-full text-sm">
                <thead>
                  <tr className="border-b border-gray-200 text-left text-xs font-medium uppercase text-gray-500">
                    <th className="pb-2 pr-4"><HeaderWithInfo label="Rank" info={COLUMN_INFO.practitionerRanking.rank} /></th>
                    <th className="pb-2 pr-4"><HeaderWithInfo label="Practitioner" info={COLUMN_INFO.practitionerRanking.practitioner} /></th>
                    <th className="pb-2 pr-4"><HeaderWithInfo label="Facility" info={COLUMN_INFO.practitionerRanking.facility} /></th>
                    <th className="pb-2 pr-4"><HeaderWithInfo label="Patients" info={COLUMN_INFO.practitionerRanking.patients} /></th>
                    <th className="pb-2 pr-4"><HeaderWithInfo label="Step Compliance" info={METRIC_DEFINITIONS.practitionerStepCompliance} /></th>
                    <th className="pb-2"><HeaderWithInfo label="Steps (Compliant/Total)" info={METRIC_DEFINITIONS.practitionerSteps} /></th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {paginated.map((p) => (
                    <tr key={p.practitionerRef} className="hover:bg-gray-50">
                      <td className="py-2 pr-4 font-bold text-gray-400">{p.rank > 0 ? p.rank : '—'}</td>
                      <td className="py-2 pr-4">
                        <div className="font-medium text-gray-900">{practitionerLabel(p.practitionerRef, p.practitionerName)}</div>
                        {hasSharedName(sharedNames, p.practitionerName) && (
                          <div className="text-xs text-gray-500">{practitionerId(p.practitionerRef)}</div>
                        )}
                      </td>
                      <td className="py-2 pr-4 text-gray-600">
                        <FacilityName facilityId={p.facilityId} facilityName={p.facilityName} showId={isDuplicateName(p.facilityName)} />
                      </td>
                      <td className="py-2 pr-4">{formatNumber(p.totalPatients)}</td>
                      <td className="py-2 pr-4">
                        <span className={`inline-flex items-center rounded-full px-2 py-0.5 text-xs font-semibold ${
                          p.complianceRate == null ? 'bg-gray-50 text-gray-500' :
                          p.complianceRate >= 80 ? 'bg-green-50 text-green-700' :
                          p.complianceRate >= 50 ? 'bg-amber-50 text-amber-700' :
                          'bg-red-50 text-red-700'
                        }`}>
                          {formatPercentage(p.complianceRate)}
                        </span>
                      </td>
                      <td className="py-2">{formatNumber(p.completedSteps)} / {formatNumber(p.totalSteps)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="mt-3 flex items-center gap-4 text-xs text-gray-500">
              <span className="font-medium">Step compliance:</span>
              <span className="inline-flex items-center gap-1"><span className="h-2.5 w-2.5 rounded-full bg-green-500" /> ≥ 80%</span>
              <span className="inline-flex items-center gap-1"><span className="h-2.5 w-2.5 rounded-full bg-amber-500" /> 50–79%</span>
              <span className="inline-flex items-center gap-1"><span className="h-2.5 w-2.5 rounded-full bg-red-500" /> &lt; 50%</span>
            </div>
            {/* Pagination */}
            <div className="flex items-center justify-between border-t border-gray-100 pt-3 mt-2">
              <p className="text-xs text-gray-500">Page {page} of {totalPages} ({filtered.length} results)</p>
              <div className="flex gap-2">
                {page > 1 && (
                  <button
                    onClick={() => setPage(1)}
                    className="rounded-lg border border-gray-300 bg-white px-3 py-1.5 text-xs font-medium text-gray-700 hover:bg-gray-50"
                  >
                    ⟪ First
                  </button>
                )}
                {page > 1 && (
                  <button
                    onClick={() => setPage((p) => p - 1)}
                    className="rounded-lg border border-gray-300 bg-white px-3 py-1.5 text-xs font-medium text-gray-700 hover:bg-gray-50"
                  >
                    ← Previous
                  </button>
                )}
                {page < totalPages && (
                  <button
                    onClick={() => setPage((p) => p + 1)}
                    className="rounded-lg bg-blue-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-blue-700"
                  >
                    Next →
                  </button>
                )}
              </div>
            </div>
          </>
        ) : null}
      </Card>
    </>
  );
}
