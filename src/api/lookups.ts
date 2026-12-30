import { apiGet } from './client';
import type { ProtocolLookup, FacilityLookup } from './types';

export function getProtocols() {
  return apiGet<ProtocolLookup[]>('/lookups/protocols');
}

export function getFacilities() {
  return apiGet<FacilityLookup[]>('/lookups/facilities');
}

/** The global County filter's choices: the counties of the facility table, A to Z. */
export function getCounties() {
  return apiGet<string[]>('/lookups/counties');
}

export function getPractitioners() {
  return apiGet<string[]>('/lookups/practitioners');
}

export function getSources() {
  return apiGet<string[]>('/lookups/sources');
}

export function getPatients() {
  return apiGet<string[]>('/lookups/patients');
}
