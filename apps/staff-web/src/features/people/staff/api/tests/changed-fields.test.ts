import { describe, expect, it } from 'vitest';
import { changedFields } from '@/features/people/staff/api/changed-fields';

describe('changedFields', () => {
  it('keeps only what differs, an emptied field and a list included', () => {
    const stored = { name: 'أ', days: [30, 7], months: 12, on: true, id: 'x' };
    const next = { name: 'أ', days: [30], months: null, on: false };
    expect(changedFields(next, stored)).toEqual({ days: [30], months: null, on: false });
  });

  it('nothing changed is an empty object; what is not in the form is left alone', () => {
    expect(changedFields({ name: 'أ' }, { name: 'أ', version: 3 })).toEqual({});
  });
});
