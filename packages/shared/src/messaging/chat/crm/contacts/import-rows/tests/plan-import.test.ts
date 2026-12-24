import { describe, expect, it } from 'vitest';
import { crmImportSettingsSchema, type CrmImportTarget } from '../../contracts';
import { planImport, type CrmFieldLike } from '..';

const CITY: CrmFieldLike = {
  id: 'f1000000-0000-4000-8000-000000000001',
  name: 'المدينة',
  kind: 'text',
  choices: [],
};
const AGE: CrmFieldLike = { ...CITY, id: 'f1000000-0000-4000-8000-000000000002', kind: 'number' };
const HEADER = ['name', 'phone', 'insta', 'fb', 'tags', 'note', 'city', 'age'];
const MAPPING: CrmImportTarget[] = [
  { kind: 'name' },
  { kind: 'phone' },
  { kind: 'instagram' },
  { kind: 'messenger' },
  { kind: 'tags' },
  { kind: 'note' },
  { kind: 'field', field_id: CITY.id },
  { kind: 'field', field_id: AGE.id },
];
const row = (cells: Partial<Record<(typeof HEADER)[number], string>>): string[] =>
  HEADER.map((h) => cells[h] ?? '');
const plan = (rows: string[][], mapping = MAPPING, country = 'SA') =>
  planImport({
    header: HEADER,
    rows,
    settings: crmImportSettingsSchema.parse({ mapping, country }),
    fields: [CITY, AGE],
  });
const EMPTY = { phone: null, name: null, handles: [], tag_names: [], values: {}, note: null };

describe('planImport: one row becomes one draft', () => {
  it('reads every target of a full row', () => {
    const cells = row({
      name: ' طالب تجريبي ',
      phone: '0500000101',
      insta: '@Test.Handle',
      fb: 'facebook.com/test.page',
      tags: 'مهتم، صباحي; VIP,vip , ,مهتم',
      note: ' يفضل المساء ',
      city: ' حي تجريبي ',
      age: '١٢',
    });
    expect(plan([cells]).drafts).toEqual([
      {
        row_no: 1,
        phone: '+966500000101',
        name: 'طالب تجريبي',
        handles: [
          { channel: 'instagram', handle: 'test.handle' },
          { channel: 'messenger', handle: 'test.page' },
        ],
        tag_names: ['مهتم', 'صباحي', 'VIP'],
        values: { [CITY.id]: 'حي تجريبي', [AGE.id]: '12' },
        note: 'يفضل المساء',
      },
    ]);
  });

  it('keeps a handle-only row and leaves blank cells out', () => {
    expect(plan([row({ insta: 'test.handle' })])).toEqual({
      rows: 1,
      drafts: [{ ...EMPTY, row_no: 1, handles: [{ channel: 'instagram', handle: 'test.handle' }] }],
      invalid: [],
      repeated: [],
    });
  });

  it('reads a local number in the chosen country', () => {
    expect(plan([row({ phone: '55000101' })], MAPPING, 'QA').drafts[0]?.phone).toBe('+97455000101');
  });

  it('ignores ignored columns, columns past the header and fields that no longer exist', () => {
    const gone = 'f1000000-0000-4000-8000-000000000009';
    const mapping: CrmImportTarget[] = [
      { kind: 'ignore' },
      { kind: 'phone' },
      { kind: 'field', field_id: gone },
      ...MAPPING.slice(3),
      { kind: 'name' },
    ];
    const cells = [...row({ name: 'x', phone: '0500000101', insta: 'not used' }), 'past'];
    expect(plan([cells], mapping).drafts).toEqual([
      { ...EMPTY, row_no: 1, phone: '+966500000101' },
    ]);
  });

  it('takes the first filled cell of two columns mapped to one target and joins notes', () => {
    const mapping: CrmImportTarget[] = [{ kind: 'phone' }, { kind: 'phone' }, ...MAPPING.slice(2)];
    const mapped = mapping.map((t, i) => (i === 0 ? { kind: 'note' as const } : t));
    expect(plan([row({ phone: '0500000102', insta: 'h' })], mapping).drafts[0]?.phone).toBe(
      '+966500000102',
    );
    expect(plan([row({ name: 'أ', note: 'ب', phone: '0500000101' })], mapped).drafts).toEqual([
      { ...EMPTY, row_no: 1, phone: '+966500000101', note: 'أ\nب' },
    ]);
  });
});

describe('planImport: tags and blank field cells', () => {
  it('dedupes tags by their lower case only', () => {
    const cells = row({ phone: '0500000101', tags: 'ß,SS,ss' });
    expect(plan([cells]).drafts[0]?.tag_names).toEqual(['ß', 'SS']);
  });

  it('skips a field cell of spaces instead of refusing the row', () => {
    const cells = row({ phone: '0500000101', city: '   ', age: ' ' });
    expect(plan([cells]).drafts[0]?.values).toEqual({});
  });
});

describe('planImport: invalid rows are held back with their reason', () => {
  it.each([
    ['no phone and no handle', row({ name: 'x', tags: 'مهتم' }), 'no_phone_or_handle'],
    ['a handle that is no handle', row({ insta: 'two words' }), 'no_phone_or_handle'],
    ['a broken phone', row({ phone: '123' }), 'invalid_phone'],
    ['a phone that reads two ways', row({ phone: '500000101' }), 'ambiguous_phone'],
    ['a spreadsheet-damaged phone', row({ phone: '9.66551E+11' }), 'damaged_phone'],
    ['a bad field value', row({ phone: '0500000101', age: 'ten' }), 'invalid_field'],
    ['a bad phone before a bad field', row({ phone: '123', age: 'ten' }), 'invalid_phone'],
    ['a bad field before a missing phone', row({ age: 'ten' }), 'invalid_field'],
  ])('%s', (_, cells, reason) => {
    expect(plan([cells])).toEqual({
      rows: 1,
      drafts: [],
      invalid: [{ row_no: 1, reason }],
      repeated: [],
    });
  });

  it('numbers the data rows from 1 and keeps the valid ones', () => {
    const result = plan([row({ phone: '123' }), row({ phone: '0500000101' }), row({})]);
    expect(result.invalid.map((r) => r.row_no)).toEqual([1, 3]);
    expect(result.drafts.map((d) => d.row_no)).toEqual([2]);
    expect(result.rows).toBe(3);
  });

  it('plans nothing for no rows', () => {
    expect(plan([])).toEqual({ rows: 0, drafts: [], invalid: [], repeated: [] });
  });
});
