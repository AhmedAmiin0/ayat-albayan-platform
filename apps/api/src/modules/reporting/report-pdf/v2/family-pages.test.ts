import type { ReportPageLine } from '@ab/shared';
import { describe, expect, it } from 'vitest';
import { STUB_ASSETS } from '@/modules/reporting/report-pdf/report-pdf.fakes';
import { content, familyModel, QURAN_CONTENT } from './family.fakes';
import { pagesHtml } from './family-pages';
import { familyHtml } from './family-template';

const TITLE = 'ملاحظات على صفحات الكتب';
const BOOK = 'b0000000-0000-4000-8000-000000000001';
const line = (over: Partial<ReportPageLine> = {}): ReportPageLine => ({
  book_id: BOOK,
  book: 'نور البيان',
  page: 14,
  mistake: 2,
  tajweed: 0,
  highlight: 0,
  notes: [],
  ...over,
});
const withLines = (pageLines: ReportPageLine[]) =>
  familyModel({ content: content({ ...QURAN_CONTENT, pageLines }) });

describe('the kept book page lines in the v2 family PDF (docs/74 «Report»)', () => {
  it('prints each page as «book، صفحة n: counts، notes» in Arabic-Indic numbers', () => {
    const html = pagesHtml(withLines([line({ tajweed: 1, notes: ['مد الألف', 'الشدة'] })]));
    expect(html).toContain(TITLE);
    expect(html).toContain('نور البيان، صفحة ١٤: خطأ ٢، تجويد ١، ملاحظة: مد الألف؛ الشدة');
  });

  it('counts the highlighter bands of a page, a page with bands only included (docs/78)', () => {
    const html = pagesHtml(withLines([line({ mistake: 0, highlight: 2 })]));
    expect(html).toContain('نور البيان، صفحة ١٤: تظليل ٢');
  });

  it('leaves out a zero count, and a page with nothing counted shows the page only', () => {
    expect(pagesHtml(withLines([line({ mistake: 0, notes: ['قف'] })]))).toContain(
      'نور البيان، صفحة ١٤: ملاحظة: قف<',
    );
    expect(pagesHtml(withLines([line({ mistake: 0 })]))).toContain('نور البيان، صفحة ١٤<');
  });

  it('keeps the order the teacher kept and prints every line', () => {
    const html = pagesHtml(withLines([line({ page: 3 }), line({ book: 'القاعدة', page: 120 })]));
    expect(html.indexOf('صفحة ٣')).toBeLessThan(html.indexOf('صفحة ١٢٠'));
  });

  it('escapes the book title and the notes', () => {
    const html = pagesHtml(withLines([line({ book: '<i>', notes: ['<b>'] })]));
    expect(html).not.toContain('<i>');
    expect(html).not.toContain('<b>');
    expect(html).toContain('&lt;b&gt;');
  });

  it('no kept lines, or a report from before them: no section', () => {
    expect(pagesHtml(withLines([]))).toBe('');
    expect(pagesHtml(familyModel())).toBe('');
  });

  it('the page shows them after the word marks, and not for an absent lesson', () => {
    const page = familyHtml(withLines([line()]), STUB_ASSETS);
    expect(page.indexOf(TITLE)).toBeGreaterThan(page.indexOf('ما أنجزه اليوم'));
    const absent = familyHtml({ ...withLines([line()]), attendance: 'absent' }, STUB_ASSETS);
    expect(absent).not.toContain(TITLE);
  });
});
