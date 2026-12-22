import { describe, expect, it } from 'vitest';
import { crmImportSettingsSchema } from '../../contracts';
import { planImport } from '..';

const HEADER = ['name', 'phone', 'insta', 'fb'];
const settings = crmImportSettingsSchema.parse({
  mapping: [{ kind: 'name' }, { kind: 'phone' }, { kind: 'instagram' }, { kind: 'messenger' }],
});
const row = (cells: Partial<Record<(typeof HEADER)[number], string>>): string[] =>
  HEADER.map((h) => cells[h] ?? '');
const plan = (...rows: string[][]) => planImport({ header: HEADER, rows, settings, fields: [] });
const people = (result: ReturnType<typeof plan>) =>
  result.drafts.map((d) => [d.row_no, d.phone, d.handles.map((h) => h.handle)]);

describe('planImport: two different phones are two people (docs/77-crm-contacts-review 2.9)', () => {
  it('never folds rows whose phones differ, even with the same handle', () => {
    const result = plan(
      row({ insta: 'h', phone: '0500000101' }),
      row({ insta: 'h', phone: '0500000102' }),
      row({ phone: '0500000102', name: 'ث' }),
    );
    expect(people(result)).toEqual([
      [1, '+966500000101', ['h']],
      [2, '+966500000102', ['h']],
    ]);
    expect(result.repeated).toEqual([3]);
  });

  it('folds a row with no phone into the first person holding its handle', () => {
    const result = plan(
      row({ insta: 'h', phone: '0500000101' }),
      row({ insta: 'h', phone: '0500000102' }),
      row({ insta: 'h', name: 'بلا رقم' }),
    );
    expect(people(result)).toEqual([
      [1, '+966500000101', ['h']],
      [2, '+966500000102', ['h']],
    ]);
    expect(result.drafts[0]?.name).toBe('بلا رقم');
    expect(result.repeated).toEqual([3]);
  });

  it('folds a row that links two earlier rows, all three into the lowest', () => {
    const result = plan(
      row({ phone: '0500000101', name: 'أول' }),
      row({ insta: 'h', name: 'ثان' }),
      row({ phone: '0500000101', insta: 'h' }),
      row({ insta: 'h' }),
    );
    expect(people(result)).toEqual([[1, '+966500000101', ['h']]]);
    expect(result.drafts[0]?.name).toBe('أول');
    expect(result.repeated).toEqual([2, 3, 4]);
  });

  it('fills a linked person in row order: the earlier row wins over the linking one', () => {
    const result = plan(
      row({ insta: 'a' }),
      row({ fb: 'b', name: 'ثان' }),
      row({ insta: 'a', fb: 'b', name: 'ثالث' }),
    );
    expect(result.drafts).toHaveLength(1);
    expect(result.drafts[0]).toMatchObject({ row_no: 1, name: 'ثان' });
    expect(result.repeated).toEqual([2, 3]);
  });

  it('links two earlier rows only while their phones agree', () => {
    const result = plan(
      row({ insta: 'a', phone: '0500000101' }),
      row({ fb: 'b', phone: '0500000102' }),
      row({ insta: 'a', fb: 'b' }),
    );
    expect(people(result)).toEqual([
      [1, '+966500000101', ['a', 'b']],
      [2, '+966500000102', ['b']],
    ]);
    expect(result.repeated).toEqual([3]);
  });
});
