import { describe, expect, it } from 'vitest';
import { hasSharedName, practitionerId, practitionerLabel, sharedPractitionerNames } from './practitioners';

describe('practitionerId', () => {
  it('drops the Practitioner/ prefix', () => {
    expect(practitionerId('Practitioner/PUID-0442828-1')).toBe('PUID-0442828-1');
    expect(practitionerId('KE-SHRPR-313B4C83')).toBe('KE-SHRPR-313B4C83');
  });
});

describe('practitionerLabel', () => {
  it('uses the name, or the ID when there is none', () => {
    expect(practitionerLabel('Practitioner/P1', 'Omar Ismail')).toBe('Omar Ismail');
    expect(practitionerLabel('Practitioner/P1', null)).toBe('P1');
    expect(practitionerLabel('Practitioner/P1', '  ')).toBe('P1');
  });
});

describe('sharedPractitionerNames', () => {
  it('finds a name carried by two IDs, ignoring case and spaces', () => {
    const shared = sharedPractitionerNames([
      { practitionerRef: 'Practitioner/KE-SHRPR-313B4C83', practitionerName: 'OMAR MOHAMUD ISMAIL' },
      { practitionerRef: 'Practitioner/PUID-0442828-1', practitionerName: 'Omar Mohamud Ismail ' },
      { practitionerRef: 'Practitioner/PUID-1', practitionerName: 'Asha Ali' },
    ]);

    expect(hasSharedName(shared, 'omar mohamud ismail')).toBe(true);
    expect(hasSharedName(shared, 'Asha Ali')).toBe(false);
  });

  it('does not count one ID listed twice, or rows without a name', () => {
    const shared = sharedPractitionerNames([
      { practitionerRef: 'Practitioner/P1', practitionerName: 'Asha Ali' },
      { practitionerRef: 'P1', practitionerName: 'Asha Ali' },
      { practitionerRef: 'Practitioner/P2', practitionerName: null },
      { practitionerRef: 'Practitioner/P3', practitionerName: null },
    ]);

    expect(shared.size).toBe(0);
    expect(hasSharedName(shared, null)).toBe(false);
  });
});
