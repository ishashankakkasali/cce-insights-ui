import { apiGet } from './client';
import type { IngestionFunnel, RejectionAnalytics, SourceDataQuality, PipelineLoss } from './types';

export function getIngestionFunnel(params?: {
  facilityId?: string;
  county?: string;
  source?: string;
  startDate?: string;
  endDate?: string;
  interval?: string;
}): Promise<IngestionFunnel> {
  return apiGet('/ingestion/funnel', params);
}

export function getIngestionRejections(params?: {
  facilityId?: string;
  county?: string;
  source?: string;
  startDate?: string;
  endDate?: string;
}): Promise<RejectionAnalytics> {
  return apiGet('/ingestion/rejections', params);
}

export function getSourceQuality(params?: {
  facilityId?: string;
  county?: string;
  startDate?: string;
  endDate?: string;
}): Promise<SourceDataQuality> {
  return apiGet('/ingestion/source-quality', params);
}

export function getPipelineLoss(params?: {
  facilityId?: string;
  county?: string;
  startDate?: string;
  endDate?: string;
}): Promise<PipelineLoss> {
  return apiGet('/ingestion/pipeline-loss', params);
}
