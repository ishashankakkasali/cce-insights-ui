// Practitioner references arrive as "Practitioner/<id>"; the pages show the bare ID.

/** The practitioner's ID without the "Practitioner/" prefix, e.g. "PUID-0442828-1". */
export function practitionerId(ref: string): string {
  return ref.replace(/^Practitioner\//, '');
}

/** The practitioner's name, or their ID when the source gave no name. */
export function practitionerLabel(ref: string, name: string | null | undefined): string {
  return name?.trim() ? name : practitionerId(ref);
}

/**
 * Names (trimmed, case ignored) that more than one practitioner ID carries. Such rows show the ID
 * under the name, so two practitioners with one name, or one person the source sends under two IDs,
 * can be told apart. A row without a name is left out: its label is already its ID.
 */
export function sharedPractitionerNames(
  rows: readonly { practitionerRef: string; practitionerName: string | null }[] | undefined,
): Set<string> {
  const idsByName = new Map<string, Set<string>>();
  for (const row of rows ?? []) {
    const name = row.practitionerName?.trim().toLowerCase();
    if (!name) continue;
    const ids = idsByName.get(name) ?? new Set<string>();
    ids.add(practitionerId(row.practitionerRef));
    idsByName.set(name, ids);
  }
  return new Set([...idsByName].filter(([, ids]) => ids.size > 1).map(([name]) => name));
}

/** Whether a row's name is one of {@link sharedPractitionerNames}. */
export function hasSharedName(shared: Set<string>, name: string | null | undefined): boolean {
  const key = name?.trim().toLowerCase();
  return !!key && shared.has(key);
}
