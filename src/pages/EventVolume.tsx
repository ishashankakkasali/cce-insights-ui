import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { PageHeader } from '../components/shared/PageHeader';
import { MetricCard } from '../components/shared/MetricCard';
import { Card } from '../components/shared/Card';
import { LoadingSpinner } from '../components/shared/LoadingSpinner';
import { ErrorAlert } from '../components/shared/ErrorAlert';
import { CursorPagination } from '../components/shared/CursorPagination';
import { EventTrendChart } from '../components/charts/EventTrendChart';
import { ResourceTypeBarChart } from '../components/charts/ResourceTypeBarChart';
import { ProcessingQualityChart } from '../components/charts/ProcessingQualityChart';
import {
  useEventSummary, useEventTrends, useEventsByResourceType,
  useEventsByFacility, useEventsByPractitioner, useEventsBySource, useProcessingQuality,
} from '../hooks/useEventVolume';
import { formatNumber, formatPercentage } from '../utils/formatters';
import { INTERVAL_OPTIONS } from '../config';
import { useIsDuplicateFacilityName } from '../hooks/useFacilityNames';
import { useCursorPaging } from '../hooks/useCursorPaging';
import { useDebouncedValue } from '../hooks/useDebouncedValue';
import { FacilityName } from '../components/shared/FacilityName';
import { HeaderWithInfo } from '../components/shared/InfoTip';
import { COLUMN_INFO } from '../utils/metricDefinitions';

const EVENTS_TABLE_PAGE_SIZE = 20;

type Tab = 'resource-type' | 'facility' | 'practitioner' | 'source' | 'processing-quality';

/** The search for the open table, at the right end of the tab bar, so the card starts with its table. */
function TableSearch({ label, placeholder, value, onChange }: {
  label: string; placeholder: string; value: string; onChange: (v: string) => void;
}) {
  return (
    <input
      type="search"
      aria-label={label}
      placeholder={placeholder}
      value={value}
      onChange={(e) => onChange(e.target.value)}
      className="mb-1.5 w-64 rounded-lg border border-gray-300 bg-white px-3 py-1.5 text-sm placeholder-gray-400 focus:border-blue-500 focus:ring-1 focus:ring-blue-500"
    />
  );
}

export default function EventVolume() {
  const [interval, setInterval] = useState('weekly');
  const [activeTab, setActiveTab] = useState<Tab>('resource-type');
  const facilityPaging = useCursorPaging();
  const practPaging = useCursorPaging();
  // Each table's search runs in the service, over the whole list, once typing pauses.
  const [facilitySearch, setFacilitySearch] = useState('');
  const [practSearch, setPractSearch] = useState('');
  const facilityQuery = useDebouncedValue(facilitySearch.trim());
  const practQuery = useDebouncedValue(practSearch.trim());
  const { reset: resetFacilityPaging } = facilityPaging;
  const { reset: resetPractPaging } = practPaging;
  // A new search is a new list: start again from its first page.
  useEffect(() => { resetFacilityPaging(); }, [facilityQuery, resetFacilityPaging]);
  useEffect(() => { resetPractPaging(); }, [practQuery, resetPractPaging]);

  const summary = useEventSummary();
  const trends = useEventTrends(interval);
  const byResourceType = useEventsByResourceType();
  // Both tables are paged by the API; a limit is what turns paging on for the by-facility list.
  const byFacility = useEventsByFacility({
    limit: EVENTS_TABLE_PAGE_SIZE, cursor: facilityPaging.cursor, search: facilityQuery || undefined });
  const byPractitioner = useEventsByPractitioner({
    limit: EVENTS_TABLE_PAGE_SIZE, cursor: practPaging.cursor, search: practQuery || undefined });
  const facilityRows = useMemo(
    () => [...(byFacility.data?.data ?? []), ...(byPractitioner.data?.data ?? [])],
    [byFacility.data, byPractitioner.data]);
  const isDuplicateName = useIsDuplicateFacilityName(facilityRows);
  const bySource = useEventsBySource();
  const quality = useProcessingQuality();

  const events = summary.data;

  const tabs: { key: Tab; label: string }[] = [
    { key: 'resource-type', label: 'By Resource Type' },
    { key: 'facility', label: 'By Facility' },
    { key: 'practitioner', label: 'By Practitioner' },
    { key: 'source', label: 'By Source' },
    { key: 'processing-quality', label: 'Processing Quality' },
  ];

  return (
    <>
      <PageHeader title="Event Volume & Activity" description="Clinical event metrics — volume by resource type, facility, practitioner, source" />

      {summary.isLoading ? <LoadingSpinner /> : summary.error ? <ErrorAlert error={summary.error} /> : events ? (
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
          <MetricCard title="Total Events" value={formatNumber(events.totalEvents)} description="Total inbound clinical events (FHIR resources) received from all sources." />
          <MetricCard title="Matched Rate" value={events.processingStatusBreakdown?.matched ? formatPercentage(events.processingStatusBreakdown.matched.percentage) : '—'} description="Percentage of events successfully matched to a protocol step instance." />
          <MetricCard title="Zero Match" value={events.processingStatusBreakdown?.zeroMatch ? formatPercentage(events.processingStatusBreakdown.zeroMatch.percentage) : '—'} description="Percentage of events that could not be matched to any protocol step (no eligible patient or step found)." />
          <MetricCard title="Duplicate Rate" value={events.processingStatusBreakdown?.duplicate ? formatPercentage(events.processingStatusBreakdown.duplicate.percentage) : '—'} description="Percentage of events identified as duplicates of previously processed events." />
        </div>
      ) : null}

      <Card title="Volume Trends" className="mt-6"
        action={
          <div className="flex gap-1">
            {INTERVAL_OPTIONS.map((opt) => (
              <button
                key={opt.value}
                onClick={() => setInterval(opt.value)}
                className={`rounded-md px-2.5 py-1 text-xs font-medium transition-colors ${
                  interval === opt.value ? 'bg-blue-600 text-white' : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        }
      >
        {trends.isLoading ? <LoadingSpinner /> : trends.data ? (
          <EventTrendChart data={trends.data.trends} />
        ) : null}
      </Card>

      <div className="mt-6">
        <div className="flex items-end border-b border-gray-200">
          {tabs.map((tab) => (
            <button
              key={tab.key}
              onClick={() => setActiveTab(tab.key)}
              className={`px-4 py-2 text-sm font-medium border-b-2 transition-colors ${
                activeTab === tab.key
                  ? 'border-blue-600 text-blue-600'
                  : 'border-transparent text-gray-500 hover:text-gray-700'
              }`}
            >
              {tab.label}
            </button>
          ))}
          <div className="flex-1" />
          {activeTab === 'facility' && (
            <TableSearch label="Search Facility" placeholder="Search facility by name or ID..."
              value={facilitySearch} onChange={setFacilitySearch} />
          )}
          {activeTab === 'practitioner' && (
            <TableSearch label="Search Practitioner" placeholder="Search practitioner by name or ID..."
              value={practSearch} onChange={setPractSearch} />
          )}
        </div>

        <div className="mt-4">
          {activeTab === 'resource-type' && (
            <Card>
              {byResourceType.isLoading ? <LoadingSpinner /> : byResourceType.error ? <ErrorAlert error={byResourceType.error} /> : byResourceType.data ? (
                <ResourceTypeBarChart data={byResourceType.data} />
              ) : null}
            </Card>
          )}

          {activeTab === 'facility' && (
            <Card>
              {byFacility.isLoading ? <LoadingSpinner /> : byFacility.error ? <ErrorAlert error={byFacility.error} /> : byFacility.data ? (
                <>
                  <div className="overflow-x-auto">
                    <table className="min-w-full text-sm">
                      <thead>
                        <tr className="border-b border-gray-200 text-left text-xs font-medium uppercase text-gray-500">
                          <th className="pb-2 pr-4"><HeaderWithInfo label="Facility" info={COLUMN_INFO.eventsByFacility.facility} /></th>
                          <th className="pb-2 pr-4"><HeaderWithInfo label="Total Events" info={COLUMN_INFO.eventsByFacility.totalEvents} /></th>
                          <th className="pb-2"><HeaderWithInfo label="Resource Types" info={COLUMN_INFO.eventsByFacility.resourceTypes} /></th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-gray-100">
                        {byFacility.data.data.length === 0 && (
                          <tr><td colSpan={3} className="py-6 text-center text-gray-400">
                            {facilityQuery ? `No facility matches "${facilityQuery}".` : 'No events in this range.'}
                          </td></tr>
                        )}
                        {byFacility.data.data.map((f) => (
                          <tr key={f.facilityId} className="hover:bg-gray-50">
                            <td className="py-2 pr-4">
                              <FacilityName facilityId={f.facilityId} facilityName={f.facilityName} showId={isDuplicateName(f.facilityName)} className="font-medium text-gray-900" />
                            </td>
                            <td className="py-2 pr-4">{formatNumber(f.totalEvents)}</td>
                            <td className="py-2 text-gray-600">{f.byResourceType.map((r) => `${r.resourceType}: ${r.count}`).join(', ')}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                  <CursorPagination
                    hasMore={byFacility.data.pagination.has_more}
                    nextCursor={byFacility.data.pagination.next_cursor}
                    onNext={facilityPaging.next}
                    onPrevious={facilityPaging.previous}
                    onReset={facilityPaging.reset}
                    currentPage={facilityPaging.page}
                  />
                </>
              ) : null}
            </Card>
          )}

          {activeTab === 'practitioner' && (
            <Card>
              {byPractitioner.isLoading ? <LoadingSpinner /> : byPractitioner.error ? <ErrorAlert error={byPractitioner.error} /> : byPractitioner.data ? (
                <>
                  <div className="overflow-x-auto">
                    <table className="min-w-full text-sm">
                      <thead>
                        <tr className="border-b border-gray-200 text-left text-xs font-medium uppercase text-gray-500">
                          <th className="pb-2 pr-4"><HeaderWithInfo label="Practitioner" info={COLUMN_INFO.eventsByPractitioner.practitioner} /></th>
                          <th className="pb-2 pr-4"><HeaderWithInfo label="Display Name" info={COLUMN_INFO.eventsByPractitioner.displayName} /></th>
                          <th className="pb-2 pr-4"><HeaderWithInfo label="Facility" info={COLUMN_INFO.eventsByPractitioner.facility} /></th>
                          <th className="pb-2"><HeaderWithInfo label="Total Events" info={COLUMN_INFO.eventsByPractitioner.totalEvents} /></th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-gray-100">
                        {byPractitioner.data.data.length === 0 && (
                          <tr><td colSpan={4} className="py-6 text-center text-gray-400">
                            {practQuery ? `No practitioner matches "${practQuery}".` : 'No events in this range.'}
                          </td></tr>
                        )}
                        {byPractitioner.data.data.map((p) => (
                          <tr key={p.practitionerRef} className="hover:bg-gray-50">
                            <td className="py-2 pr-4 font-medium text-gray-900">{p.practitionerRef.replace(/^Practitioner\//, '')}</td>
                            <td className="py-2 pr-4 text-gray-600">{p.practitionerDisplay || '—'}</td>
                            <td className="py-2 pr-4 text-gray-600">
                              <FacilityName facilityId={p.facilityId} facilityName={p.facilityName} showId={isDuplicateName(p.facilityName)} />
                            </td>
                            <td className="py-2">{formatNumber(p.totalEvents)}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                  <CursorPagination
                    hasMore={byPractitioner.data.pagination.has_more}
                    nextCursor={byPractitioner.data.pagination.next_cursor}
                    onNext={practPaging.next}
                    onPrevious={practPaging.previous}
                    onReset={practPaging.reset}
                    currentPage={practPaging.page}
                  />
                </>
              ) : null}
            </Card>
          )}

          {activeTab === 'source' && (
            <Card>
              {bySource.isLoading ? <LoadingSpinner /> : bySource.error ? <ErrorAlert error={bySource.error} /> : bySource.data ? (
                <div className="overflow-x-auto">
                  <table className="min-w-full text-sm">
                    <thead>
                      <tr className="border-b border-gray-200 text-left text-xs font-medium uppercase text-gray-500">
                        <th className="pb-2 pr-4"><HeaderWithInfo label="Source" info={COLUMN_INFO.eventsBySource.source} /></th>
                        <th className="pb-2 pr-4"><HeaderWithInfo label="Total Events" info={COLUMN_INFO.eventsBySource.totalEvents} /></th>
                        <th className="pb-2"><HeaderWithInfo label="By Status" info={COLUMN_INFO.eventsBySource.byStatus} /></th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-100">
                      {bySource.data.map((s) => (
                        <tr key={s.source} className="hover:bg-gray-50">
                          <td className="py-2 pr-4 font-medium text-gray-900">{s.source}</td>
                          <td className="py-2 pr-4">{formatNumber(s.totalEvents)}</td>
                          <td className="py-2 text-gray-600">{s.byResourceType.map((r) => `${r.resourceType}: ${r.count}`).join(', ')}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : null}
            </Card>
          )}

          {activeTab === 'processing-quality' && (
            <Card>
              {quality.isLoading ? <LoadingSpinner /> : quality.error ? <ErrorAlert error={quality.error} /> : quality.data?.bySource?.length ? (
                <ProcessingQualityChart data={quality.data.bySource} />
              ) : quality.data ? (
                <p className="py-8 text-center text-sm text-gray-500">No processing quality data available</p>
              ) : null}
            </Card>
          )}
        </div>
      </div>

      <div className="mt-4">
        <Link to="/events/source-comparison" className="text-sm font-medium text-blue-600 hover:text-blue-700">
          Compare Sources →
        </Link>
      </div>
    </>
  );
}
