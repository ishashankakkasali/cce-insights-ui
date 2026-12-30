import { getEnv } from '../env';

/**
 * The global area filter (the one before Facility) and what it is called: "County" in Kenya,
 * "District" in Rwanda. Set by VITE_AREA_FILTER_LABEL, read at runtime like VITE_TIMEZONE, with
 * each branch's default baked in by its Dockerfile. Empty means there is no area filter: the
 * header shows only Facility and the dates, and pages filter by facility alone.
 *
 * In the code and the API the area is still called `county` (`?county=`, `/lookups/counties`).
 */
export interface AreaWords {
  /** As a heading: "County". */
  label: string;
  /** Mid-sentence: "county". */
  one: string;
  /** Mid-sentence, plural: "counties". */
  many: string;
}

function plural(word: string): string {
  return /[^aeiou]y$/.test(word) ? `${word.slice(0, -1)}ies` : `${word}s`;
}

/** The area filter's words, or null when the deployment has no area filter. */
export function areaFilter(): AreaWords | null {
  const label = getEnv('VITE_AREA_FILTER_LABEL').trim();
  if (!label) return null;
  const one = label.toLowerCase();
  return { label, one, many: plural(one) };
}
