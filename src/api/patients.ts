import { apiGet } from './client';
import { apiGetPaginated } from './client';
import type {
  PatientTimeline, ProtocolTracking, ProtocolTrackingDetail,
  PatientEvent, PatientDeviation, AtRiskHotspot, RepeatDeviationPatient,
} from './types';

export function getPatientTimeline(
  patientId: string,
  params?: { startDate?: string; endDate?: string },
): Promise<PatientTimeline> {
  return apiGet(`/patients/${encodeURIComponent(patientId)}/compliance-timeline`, {
    startDate: params?.startDate,
    endDate: params?.endDate,
  });
}

export function getPatientProtocolTracking(patientId: string): Promise<ProtocolTracking[]> {
  return apiGet(`/patients/${encodeURIComponent(patientId)}/protocol-tracking`);
}

export function getPatientProtocolTrackingDetail(
  patientId: string,
  protocolInstanceId: string,
): Promise<ProtocolTrackingDetail> {
  return apiGet(
    `/patients/${encodeURIComponent(patientId)}/protocol-tracking/${encodeURIComponent(protocolInstanceId)}`,
  );
}

export function getPatientEvents(
  patientId: string,
  params?: {
    resourceType?: string;
    source?: string;
    startDate?: string;
    endDate?: string;
    limit?: number;
  },
): Promise<PatientEvent[]> {
  return apiGet(`/patients/${encodeURIComponent(patientId)}/events`, {
    resourceType: params?.resourceType,
    source: params?.source,
    startDate: params?.startDate,
    endDate: params?.endDate,
    limit: params?.limit?.toString(),
  });
}

export function getPatientDeviations(
  patientId: string,
  params?: { deviationType?: string; startDate?: string; endDate?: string },
): Promise<PatientDeviation[]> {
  return apiGet(`/patients/${encodeURIComponent(patientId)}/deviations`, {
    deviationType: params?.deviationType,
    startDate: params?.startDate,
    endDate: params?.endDate,
  });
}

export function getAtRiskHotspots(params?: {
  protocolDefinitionId?: string;
  facilityId?: string;
  county?: string;
  startDate?: string;
  endDate?: string;
  limit?: number;
  cursor?: string;
  search?: string;
}) {
  return apiGetPaginated<AtRiskHotspot>('/patients/at-risk-hotspots', {
    protocolDefinitionId: params?.protocolDefinitionId,
    facilityId: params?.facilityId,
    county: params?.county,
    startDate: params?.startDate,
    endDate: params?.endDate,
    limit: params?.limit?.toString(),
    cursor: params?.cursor,
    search: params?.search,
  });
}

export function getRepeatDeviations(params?: {
  minDeviations?: number;
  facilityId?: string;
  county?: string;
  protocolDefinitionId?: string;
  startDate?: string;
  endDate?: string;
  limit?: number;
  cursor?: string;
}) {
  return apiGetPaginated<RepeatDeviationPatient>('/patients/repeat-deviations', {
    minDeviations: params?.minDeviations?.toString(),
    facilityId: params?.facilityId,
    county: params?.county,
    protocolDefinitionId: params?.protocolDefinitionId,
    startDate: params?.startDate,
    endDate: params?.endDate,
    limit: params?.limit?.toString(),
    cursor: params?.cursor,
  });
}
