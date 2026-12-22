import { describe, expect, it } from 'vitest';
import { crmImportSettingsSchema } from '../../contracts';
import { planImport } from '..';

const CITY = { id: 'f1000000-0000-4000-8000-000000000001', name: 'c', kind: 'text', choices: [] };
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
  planImport({ header: HEADER, rows, settings, fields: [{ ...CITY, kind: 'text' }] });

describe('planImport: rows repeated in one file are one person', () => {
  it('folds a repeated phone into the first row, which keeps its own values', () => {
    const result = plan(
      row({ name: 'أول', phone: '0500000101', tags: 'مهتم', city: 'أ' }),
      row({ name: 'ثان', phone: '+966 50 000 0101', tags: 'MUHTAM,مهتم', note: 'ن', city: 'ب' }),
    );
    expect(result.repeated).toEqual([2]);
    expect(result.drafts).toEqual([
      {
        row_no: 1,
        phone: '+966500000101',
        name: 'أول',
        handles: [],
        tag_names: ['مهتم', 'MUHTAM'],
        values: { [CITY.id]: 'أ' },
        note: 'ن',
      },
    ]);
  });

  it('fills only what the first row lacks', () => {
    const result = plan(
      row({ phone: '0500000101' }),
      row({ phone: '0500000101', name: 'ثان', city: 'ب' }),
    );
    expect(result.drafts[0]).toMatchObject({ name: 'ثان', values: { [CITY.id]: 'ب' } });
  });

  it('folds a repeated handle, adds its phone and then matches that phone too', () => {
    const result = plan(
      row({ insta: 'test.handle' }),
      row({ insta: '@TEST.HANDLE', phone: '0500000101' }),
      row({ phone: '0500000101', name: 'ث' }),
    );
    expect(result.repeated).toEqual([2, 3]);
    expect(result.drafts).toHaveLength(1);
    expect(result.drafts[0]).toMatchObject({
      row_no: 1,
      phone: '+966500000101',
      name: 'ث',
      handles: [{ channel: 'instagram', handle: 'test.handle' }],
    });
  });

  it('adds a repeat’s new handle to the person', () => {
    const result = plan(row({ phone: '0500000101' }), row({ phone: '0500000101', insta: 'h.one' }));
    expect(result.drafts[0]?.handles).toEqual([{ channel: 'instagram', handle: 'h.one' }]);
  });

  it('keeps the first handle and adds a repeat’s other one', () => {
    const result = plan(
      row({ phone: '0500000101', insta: 'h.one' }),
      row({ phone: '0500000101', insta: 'h.two' }),
    );
    expect(result.drafts[0]?.handles).toEqual([
      { channel: 'instagram', handle: 'h.one' },
      { channel: 'instagram', handle: 'h.two' },
    ]);
  });

  it('folds tags by their lower case only', () => {
    const result = plan(
      row({ phone: '0500000101', tags: 'ß' }),
      row({ phone: '0500000101', tags: 'SS,ß' }),
    );
    expect(result.drafts[0]?.tag_names).toEqual(['ß', 'SS']);
  });

  it('keeps the first phone when a repeat by handle has another one', () => {
    const result = plan(
      row({ insta: 'h', phone: '0500000101' }),
      row({ insta: 'h', phone: '0500000102' }),
      row({ phone: '0500000102' }),
    );
    expect(result.drafts.map((d) => [d.row_no, d.phone])).toEqual([
      [1, '+966500000101'],
      [3, '+966500000102'],
    ]);
    expect(result.repeated).toEqual([2]);
  });

  it('keeps different people apart and never folds an invalid row', () => {
    const result = plan(
      row({ phone: '0500000101' }),
      row({ phone: '123' }),
      row({ phone: '0500000102' }),
    );
    expect(result.drafts.map((d) => d.row_no)).toEqual([1, 3]);
    expect(result.repeated).toEqual([]);
    expect(result.invalid).toEqual([{ row_no: 2, reason: 'invalid_phone' }]);
  });

  it('(within the 1 s timeout) folds many repeats in a 5,000-row file quickly', () => {
    const rows = Array.from({ length: 5000 }, (_, i) =>
      row({ phone: `+9665000${String(i % 100).padStart(5, '0')}` }),
    );
    const result = plan(...rows);
    expect([result.drafts.length, result.repeated.length]).toEqual([100, 4900]);
  }, 1000);
});
