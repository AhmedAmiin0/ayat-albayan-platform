import { describe, expect, it } from 'vitest';
import { STUB_ASSETS } from '@/modules/reporting/report-pdf/report-pdf.fakes';
import { familyModel } from './family.fakes';
import { familyHtml } from './family-template';

const FILE = { n: 1, kind: 'pdf' as const, mb: '0.4', url: 'https://app.test/report/r1?file=f1' };

describe("familyHtml — the teacher's files", () => {
  it('lists them after the note and before the next lesson', () => {
    const page = familyHtml(familyModel({ files: [FILE] }), STUB_ASSETS);
    const at = [
      '<h2>ملاحظة المعلم/ة',
      '<h2>مرفقات المعلم/ة',
      `<a href="${FILE.url}">`,
      '<h2>الحلقة القادمة',
    ].map((t) => page.indexOf(t));
    expect(at.every((i) => i > 0)).toBe(true);
    expect([...at].sort((a, b) => a - b)).toEqual(at);
  });

  it('lists them for an absent student too', () => {
    const page = familyHtml(familyModel({ attendance: 'absent', files: [FILE] }), STUB_ASSETS);
    expect(page).toContain(`<a href="${FILE.url}">مرفق 1</a>`);
  });

  it('has no files section when there are none', () => {
    expect(familyHtml(familyModel(), STUB_ASSETS)).not.toContain('مرفقات المعلم/ة');
  });
});
