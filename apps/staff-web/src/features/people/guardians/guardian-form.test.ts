import { t } from '@ab/web-kit';
import { describe, expect, it } from 'vitest';
import { guardianPatch } from '@/features/people/guardians/guardian-form';

const VALUES = {
  name: 'ولي',
  phone: '+966501234567',
  country: '',
  source: '',
  notes: ' ',
} as const;

describe('guardianPatch', () => {
  it('names the missing name and the bad phone together', () => {
    const r = guardianPatch({ ...VALUES, name: ' ', phone: 'x' });
    expect(r.ok).toBe(false);
    expect(r).toMatchObject({ errors: { name: t.common.required } });
    expect(Object.keys(r.ok ? {} : r.errors)).toEqual(['name', 'phone']);
  });

  it('sends blanks as null', () => {
    expect(guardianPatch(VALUES)).toMatchObject({
      ok: true,
      patch: { country: null, source: null, notes: null },
    });
  });
});
