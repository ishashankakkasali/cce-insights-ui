import { apiGetPaginated } from './client';
import type { FacilityRanking, RankBy, SortOrder } from './types';

export function getFacilityRanking(params?: {
  protocolDefinitionId?: string;
  rankBy?: RankBy;
  order?: SortOrder;
  startDate?: string;
  endDate?: string;
  limit?: number;
  cursor?: string;
  /** A facility's name or ID, or part of one, ignoring case. */
  search?: string;
  /** The global Facility and County filters: the ranking keeps only that facility, or that county's. */
  facilityId?: string;
  county?: string;
}) {
  return apiGetPaginated<FacilityRanking>('/facilities/ranking', {
    protocolDefinitionId: params?.protocolDefinitionId,
    rankBy: params?.rankBy,
    order: params?.order,
    startDate: params?.startDate,
    endDate: params?.endDate,
    limit: params?.limit?.toString(),
    cursor: params?.cursor,
    search: params?.search,
    facilityId: params?.facilityId,
    county: params?.county,
  });
}
