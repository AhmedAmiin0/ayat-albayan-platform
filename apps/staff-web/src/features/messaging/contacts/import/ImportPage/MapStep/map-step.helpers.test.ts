import { describe, expect, it } from 'vitest';
import { t } from '@ab/web-kit';
import { statusOf } from '@/features/messaging/contacts/import/ImportPage/MapStep/map-step.helpers';
import { aField } from '@/features/messaging/contacts/testing/contacts-fixture';

const S = t.crm.contacts.web.import.status;
const DATE = aField(1, { kind: 'date' });
const target = { kind: 'field' as const, field_id: DATE.id };

describe('the mapping status of a column', () => {
  it('a sample its field cannot store reads «راجِع القيم»', () => {
    expect(statusOf(target, { sample: 'غدًا', fields: [DATE] })).toBe(S.check);
  });

  it('a fitting or empty sample is matched; ignore and phone keep their words', () => {
    expect(statusOf(target, { sample: '2026-11-02', fields: [DATE] })).toBe(S.matched);
    expect(statusOf(target, { sample: ' ', fields: [DATE] })).toBe(S.matched);
    expect(statusOf({ kind: 'ignore' }, { sample: 'x', fields: [] })).toBe(S.ignored);
    expect(statusOf({ kind: 'phone' }, { sample: '0500000101', fields: [] })).toBe(S.phone);
  });
});
