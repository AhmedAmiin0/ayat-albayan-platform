import { crmImportSettingsSchema, parseCsv, planImport } from '@ab/shared';
import { describe, expect, it } from 'vitest';
import { invalidCsv } from './invalid-csv';

const COLUMNS = ['name', 'phone', 'instagram'];
const settings = crmImportSettingsSchema.parse({
  mapping: [{ kind: 'name' }, { kind: 'phone' }, { kind: 'instagram' }],
});

describe('invalidCsv: the corrected file can be uploaded again (review 2.14)', () => {
  it('reads an escaped handle and a spaced number back as typed', () => {
    const held = [
      {
        row_no: 1,
        cells: ['n'.repeat(201), '+966 50 000 0101', '@Test.Handle'],
        state: 'invalid',
        reason: 'name_too_long',
      },
    ];
    const csv = invalidCsv(COLUMNS, held);
    expect(csv).toContain(`"'+966 50 000 0101","'@Test.Handle"`);
    const parsed = parseCsv(csv.replace(/^\uFEFF/, ''));
    if (!parsed.ok) throw new Error(parsed.code);
    const corrected = parsed.rows.map((cells) => ['اسم مصحح', ...cells.slice(1, 3)]);
    const plan = planImport({
      header: parsed.header.slice(0, 3),
      rows: corrected,
      settings,
      fields: [],
    });
    expect(plan.invalid).toEqual([]);
    expect(plan.drafts).toEqual([
      expect.objectContaining({
        phone: '+966500000101',
        handles: [{ channel: 'instagram', handle: 'test.handle' }],
      }),
    ]);
  });

  it("names an academy number's reason in its own words", () => {
    const held = [
      { row_no: 1, cells: ['x', '+966500000101', ''], state: 'invalid', reason: 'academy_number' },
    ];
    expect(invalidCsv(COLUMNS, held)).toContain('"+966500000101","","رقم من أرقام الأكاديمية"');
  });

  it('drops the apostrophe it put before a tab or a carriage return on the way back', () => {
    const cells = ['\tاسم', '+966500000101', '\rhandle.one'];
    const held = [{ row_no: 1, cells, state: 'invalid', reason: 'name_too_long' }];
    const parsed = parseCsv(invalidCsv(COLUMNS, held).replace(/^\uFEFF/, ''));
    if (!parsed.ok) throw new Error(parsed.code);
    const rows = parsed.rows.map((r) => r.slice(0, 3));
    const plan = planImport({ header: COLUMNS, rows, settings, fields: [] });
    expect(plan.drafts[0]?.name?.startsWith("'")).toBe(false);
    expect(plan.drafts[0]?.handles).toEqual([{ channel: 'instagram', handle: 'handle.one' }]);
  });
});
