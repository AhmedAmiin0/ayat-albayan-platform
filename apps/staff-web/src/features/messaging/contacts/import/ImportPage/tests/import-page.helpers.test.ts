import { describe, expect, it } from 'vitest';
import {
  settingsOf,
  targetOf,
  targetValue,
} from '@/features/messaging/contacts/import/ImportPage/import-page.helpers';

const FIELD = 'f0000000-0000-4000-8000-000000000001';
const PERSON = 'b1000000-0000-4000-8000-000000000003';

describe('import choices', () => {
  it('a target and its option value go both ways', () => {
    expect(targetValue({ kind: 'phone' })).toBe('phone');
    expect(targetValue({ kind: 'field', field_id: FIELD })).toBe(`field:${FIELD}`);
    expect(targetOf(`field:${FIELD}`)).toEqual({ kind: 'field', field_id: FIELD });
    expect(targetOf('ignore')).toEqual({ kind: 'ignore' });
    expect(() => targetOf('nonsense')).toThrow();
  });

  it('the PUT body: none, auto or one person; the tag as chosen', () => {
    const choices = {
      mapping: [{ kind: 'name' as const }],
      rule: 'fill' as const,
      country: 'EG' as const,
      tagId: '',
      newTag: '',
      owner: 'auto',
    };
    expect(settingsOf(choices, null)).toEqual({
      mapping: [{ kind: 'name' }],
      rule: 'fill',
      country: 'EG',
      tag_id: null,
      tag_name: null,
      owner: { kind: 'auto' },
    });
    expect(settingsOf({ ...choices, owner: PERSON }, FIELD).owner).toEqual({
      kind: 'profile',
      profile_id: PERSON,
    });
    expect(settingsOf({ ...choices, owner: 'none' }, null).owner).toEqual({ kind: 'none' });
  });
});
