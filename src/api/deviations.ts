import { apiGet, apiGetPaginated } from './client';
import type {
  DeviationRecord, DeviationTrend, DeviationByAction,
  DeviationResolution, IntelligenceSummary,
} from './types';

export function getDeviations(params?: {
  deviationType?: string;
  facilityId?: string;
  county?: string;
  protocolDefinitionId?: string;
  startDate?: string;
  endDate?: string;
  /** Part of a patient ID, case ignored. */
  patientId?: string;
  sort?: string;
  limit?: number;
  cursor?: string;
}) {
  return apiGetPaginated<DeviationRecord>('/deviations', {
    deviationType: params?.deviationType,
    facilityId: params?.facilityId,
    county: params?.county,
    protocolDefinitionId: params?.protocolDefinitionId,
    startDate: params?.startDate,
    endDate: params?.endDate,
    patientId: params?.patientId,
    sort: params?.sort,
    limit: params?.limit?.toString(),
    cursor: params?.cursor,
  });
}

export function getDeviationTrends(params?: {
  interval?: string;
  facilityId?: string;
  county?: string;
  protocolDefinitionId?: string;
  startDate?: string;
  endDate?: string;
}): Promise<DeviationTrend> {
  return apiGet('/deviations/trends', {
    interval: params?.interval,
    facilityId: params?.facilityId,
    county: params?.county,
    protocolDefinitionId: params?.protocolDefinitionId,
    startDate: params?.startDate,
    endDate: params?.endDate,
  });
}

export function getDeviationsByAction(params?: {
  protocolDefinitionId?: string;
  deviationType?: string;
  facilityId?: string;
  county?: string;
  startDate?: string;
  endDate?: string;
  limit?: number;
}): Promise<DeviationByAction[]> {
  return apiGet('/deviations/by-action', {
    protocolDefinitionId: params?.protocolDefinitionId,
    deviationType: params?.deviationType,
    facilityId: params?.facilityId,
    county: params?.county,
    startDate: params?.startDate,
    endDate: params?.endDate,
    limit: params?.limit?.toString(),
  });
}

export function getDeviationResolutionRate(params?: {
  protocolDefinitionId?: string;
  facilityId?: string;
  county?: string;
  startDate?: string;
  endDate?: string;
}): Promise<DeviationResolution> {
  return apiGet('/deviations/resolution-rate', {
    protocolDefinitionId: params?.protocolDefinitionId,
    facilityId: params?.facilityId,
    county: params?.county,
    startDate: params?.startDate,
    endDate: params?.endDate,
  });
}

export function getIntelligenceSummary(params?: {
  startDate?: string;
  endDate?: string;
  facilityId?: string;
  county?: string;
}): Promise<IntelligenceSummary> {
  return apiGet('/deviations/intelligence-summary', {
    startDate: params?.startDate,
    endDate: params?.endDate,
    facilityId: params?.facilityId,
    county: params?.county,
  });
}
