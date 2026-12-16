import { describe, expect, it } from 'vitest';
import {
  absentModel,
  sampleModel,
  STUB_ASSETS,
} from '@/modules/reporting/report-pdf/report-pdf.fakes';
import { reportHtml } from './template';

const FILE = { n: 1, kind: 'image' as const, mb: '1.2', url: 'https://app.test/report/r1?file=f1' };

describe("reportHtml — the teacher's files", () => {
  it('lists them after the notes and before the signatures', () => {
    const html = reportHtml(sampleModel({ files: [FILE] }), STUB_ASSETS);
    const at = ['<span>الملاحظات', 'مرفقات المعلم/ة', `<a href="${FILE.url}">`, 'class="signs"'].map(
      (t) => html.indexOf(t),
    );
    expect(at.every((i) => i > 0)).toBe(true);
    expect([...at].sort((a, b) => a - b)).toEqual(at);
  });

  it('lists them for an absent student too', () => {
    const html = reportHtml({ ...absentModel(), files: [FILE] }, STUB_ASSETS);
    expect(html).toContain(`<a href="${FILE.url}">مرفق 1</a>`);
  });

  it('has no files section when there are none', () => {
    expect(reportHtml(sampleModel(), STUB_ASSETS)).not.toContain('مرفقات المعلم/ة');
    expect(reportHtml(sampleModel({ files: [] }), STUB_ASSETS)).not.toContain('مرفقات المعلم/ة');
  });
});
