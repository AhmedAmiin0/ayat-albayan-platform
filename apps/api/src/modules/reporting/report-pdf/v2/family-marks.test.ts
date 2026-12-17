import type { ReportWordMark } from '@ab/shared';
import { describe, expect, it } from 'vitest';
import { STUB_ASSETS } from '@/modules/reporting/report-pdf/report-pdf.fakes';
import { content, familyModel, QURAN_CONTENT } from './family.fakes';
import { marksHtml } from './family-marks';
import { familyHtml } from './family-template';

const TITLE = 'كلمات علّمتها المعلمة في الحلقة';
const withMarks = (wordMarks: ReportWordMark[]) =>
  familyModel({ content: content({ ...QURAN_CONTENT, wordMarks }) });

describe('the kept word marks in the v2 family PDF (docs/73)', () => {
  it('lists each mark by surah name and verse number with its word and kind', () => {
    const html = marksHtml(withMarks([{ word: '2:255:3', kind: 'mistake', text: 'لَا' }]));
    expect(html).toContain(TITLE);
    expect(html).toContain('سورة البقرة · الآية ٢٥٥ · كلمة &quot;لَا&quot; · خطأ في الحفظ');
  });

  it('a mark with no word text, or only its key, prints surah and verse, never the raw key', () => {
    const html = marksHtml(
      withMarks([
        { word: '2:255:3', kind: 'mistake' },
        { word: '2:255:4', kind: 'note', text: '2:255:4' },
      ]),
    );
    expect(html).toContain('سورة البقرة · الآية ٢٥٥ · خطأ في الحفظ');
    expect(html).toContain('سورة البقرة · الآية ٢٥٥ · تنبيه');
    expect(html).not.toContain('2:255');
    expect(html).not.toContain('كلمة');
  });

  it('orders the marks as the mushaf does, whatever order they were kept in', () => {
    const html = marksHtml(
      withMarks([
        { word: '2:255:3', kind: 'tajweed', text: 'لَا' },
        { word: '1:2:1', kind: 'note', text: 'ٱلْحَمْدُ' },
      ]),
    );
    expect(html.indexOf('الفاتحة')).toBeLessThan(html.indexOf('البقرة'));
    expect(html).toContain('ملاحظة تجويد');
    expect(html).toContain('تنبيه');
  });

  it('escapes the word text', () => {
    const html = marksHtml(withMarks([{ word: '1:1:1', kind: 'note', text: '<b>' }]));
    expect(html).not.toContain('<b>');
  });

  it('no kept marks, or a report from before them: no section', () => {
    expect(marksHtml(withMarks([]))).toBe('');
    expect(marksHtml(familyModel())).toBe('');
  });

  it('the page shows them after what was done today, and not for an absent lesson', () => {
    const marks: ReportWordMark[] = [{ word: '2:255:3', kind: 'mistake', text: 'لَا' }];
    const page = familyHtml(withMarks(marks), STUB_ASSETS);
    expect(page.indexOf(TITLE)).toBeGreaterThan(page.indexOf('ما أنجزه اليوم'));
    const absent = familyHtml({ ...withMarks(marks), attendance: 'absent' }, STUB_ASSETS);
    expect(absent).not.toContain(TITLE);
  });
});
