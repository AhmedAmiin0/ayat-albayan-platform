import { describe, expect, it } from 'vitest';
import { crmImportSettingsSchema } from '../../contracts';
import { planImport, type CrmFieldLike } from '..';

const CITY: CrmFieldLike = {
  id: 'f1000000-0000-4000-8000-000000000001',
  name: 'المدينة',
  kind: 'text',
  choices: [],
};
const HEADER = ['name', 'phone', 'insta', 'tags', 'note', 'city'];
const settings = crmImportSettingsSchema.parse({
  mapping: [
    { kind: 'name' },
    { kind: 'phone' },
    { kind: 'instagram' },
    { kind: 'tags' },
    { kind: 'note' },
    { kind: 'field', field_id: CITY.id },
  ],
});
const row = (cells: Partial<Record<(typeof HEADER)[number], string>>): string[] =>
  HEADER.map((h) => cells[h] ?? '');
const plan = (...rows: string[][]) =>
  planImport({ header: HEADER, rows, settings, fields: [CITY] });

describe('planImport: a cell escaped by the invalid-rows download reads as typed', () => {
  it('drops one apostrophe before = + - @', () => {
    const cells = row({
      phone: "'+966 50 000 0101",
      insta: "'@Test.Handle",
      name: "'-أ",
      city: "'=1",
    });
    expect(plan(cells).drafts[0]).toMatchObject({
      phone: '+966500000101',
      handles: [{ channel: 'instagram', handle: 'test.handle' }],
      name: '-أ',
      values: { [CITY.id]: '=1' },
    });
  });

  it('keeps an apostrophe before anything else, and two apostrophes', () => {
    const cells = row({ phone: '0500000101', name: "'أ", note: "''=x" });
    expect(plan(cells).drafts[0]).toMatchObject({ name: "'أ", note: "''=x" });
  });
});

describe('planImport: a value longer than its column is held back (review 2.12)', () => {
  it.each([
    ['name', { name: 'n'.repeat(201) }, 'name_too_long'],
    ['tag', { tags: `ok,${'t'.repeat(61)}` }, 'tag_too_long'],
    ['note', { note: 'x'.repeat(4001) }, 'note_too_long'],
    ['field value', { city: 'v'.repeat(501) }, 'value_too_long'],
  ])('a %s', (_, cells, reason) => {
    expect(plan(row({ phone: '0500000101', ...cells })).invalid).toEqual([{ row_no: 1, reason }]);
  });

  it('keeps each value at its column’s length', () => {
    const cells = row({
      phone: '0500000101',
      name: 'n'.repeat(200),
      tags: 't'.repeat(60),
      note: 'x'.repeat(4000),
      city: 'v'.repeat(500),
    });
    expect(plan(cells)).toMatchObject({ invalid: [], drafts: [{ row_no: 1 }] });
  });

  it('measures two note columns joined', () => {
    const mapping = [...settings.mapping.slice(0, 5), { kind: 'note' as const }];
    const twoNotes = crmImportSettingsSchema.parse({ mapping });
    const cells = row({ phone: '0500000101', note: 'x'.repeat(2000), city: 'y'.repeat(2000) });
    const result = planImport({ header: HEADER, rows: [cells], settings: twoNotes, fields: [] });
    expect(result.invalid).toEqual([{ row_no: 1, reason: 'note_too_long' }]);
  });

  it('names a broken phone before a long value', () => {
    expect(plan(row({ phone: '123', name: 'n'.repeat(201) })).invalid).toEqual([
      { row_no: 1, reason: 'invalid_phone' },
    ]);
  });
});
