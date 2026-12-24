import { describe, expect, it } from 'vitest';
import { crmContactRowSchema, crmFieldSchema, crmTagSchema, parseCsv } from '../../../../messaging';
import { aContactRow, aField, aTag, anImportFile } from '..';

const HIND = { id: 'a1000000-0000-4000-8000-000000000002', name: 'هند' };
const TAG = 'b1000000-0000-4000-8000-000000000001';

describe('aContactRow', () => {
  it('builds a valid bare contact with one phone by default', () => {
    expect(crmContactRowSchema.parse(aContactRow().build())).toMatchObject({
      type: 'contact',
      links: { lead_id: null, guardian_id: null, teacher_id: null },
      phones: ['+966500000101'],
      owner: null,
    });
  });

  it('a lead, a guardian and a teacher take their type from their links', () => {
    const lead = aContactRow().lead().build();
    const guardian = aContactRow().lead().guardian().build();
    const teacher = aContactRow().lead().teacherOnly().build();
    expect([lead.type, guardian.type, teacher.type]).toEqual(['lead', 'guardian', 'teacher']);
    expect(lead.stage).toBe('lead:new');
    expect(guardian).toMatchObject({ stage: 'student:active', student_code: 'AB-0001' });
    expect(teacher).toMatchObject({ stage: null, student_code: null });
    expect(teacher.links).toMatchObject({ lead_id: null, guardian_id: null });
    for (const row of [lead, guardian, teacher]) crmContactRowSchema.parse(row);
  });

  it('a handle-only contact has no phone, tags and an owner as given', () => {
    const row = aContactRow().handleOnly().tagged([TAG]).ownedBy(HIND).build();
    expect(crmContactRowSchema.parse(row)).toMatchObject({
      phones: [],
      handles: [{ channel: 'instagram', handle: 'test.handle' }],
      channels: ['instagram'],
      tag_ids: [TAG],
      owner: HIND,
    });
  });
});

describe('aTag and aField', () => {
  it('builds valid tags and fields of every kind', () => {
    expect(crmTagSchema.parse(aTag().named('VIP').colored(3).archived().build())).toMatchObject({
      name: 'VIP',
      color: 3,
      archived: true,
    });
    for (const kind of ['text', 'number', 'date', 'boolean'] as const) {
      expect(crmFieldSchema.parse(aField(kind).build())).toMatchObject({ kind, choices: [] });
    }
    expect(aField('choice').build().choices.length).toBeGreaterThan(0);
    expect(aField('text').named('الحي').withChoices(['x']).build()).toMatchObject({
      name: 'الحي',
      choices: ['x'],
    });
  });
});

describe('anImportFile', () => {
  it('writes a header and quoted rows that the parser reads back', () => {
    const text = anImportFile()
      .row({ name: 'طالب "تجريبي"', phone: '+966500000101', tags: 'مهتم, صباحي' })
      .row({ instagram: 'test.handle', note: 'سطر\nثان' })
      .build();
    expect(parseCsv(text)).toEqual({
      ok: true,
      delimiter: ',',
      header: ['الاسم', 'رقم الجوال', 'انستغرام', 'فيسبوك', 'الوسوم', 'ملاحظات'],
      rows: [
        ['طالب "تجريبي"', '+966500000101', '', '', 'مهتم, صباحي', ''],
        ['', '', 'test.handle', '', '', 'سطر\nثان'],
      ],
    });
  });

  it('writes semicolons and a BOM when asked', () => {
    const text = anImportFile().semicolons().withBom().row({ tags: 'أ;ب' }).build();
    expect(text.startsWith('\uFEFF')).toBe(true);
    const parsed = parseCsv(text);
    expect(parsed).toMatchObject({ ok: true, delimiter: ';' });
    expect(parsed.ok && parsed.rows).toEqual([['', '', '', '', 'أ;ب', '']]);
  });
});
