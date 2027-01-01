import type { ReportVerseMark } from '@ab/shared';
import { describe, expect, it } from 'vitest';
import { STUB_ASSETS } from '@/modules/reporting/report-pdf/report-pdf.fakes';
import { content, familyModel, QURAN_CONTENT } from './family.fakes';
import { versesHtml } from './family-pages';
import { familyHtml } from './family-template';

const TITLE = 'ملاحظات على أبيات الكتب';
const mark = (over: Partial<ReportVerseMark> = {}): ReportVerseMark => ({
  book_id: 'b0000000-0000-4000-8000-000000000001',
  book: 'تحفة الأطفال',
  verse: 12,
  half: 1,
  word: 'كَرِّرَنَّهْ',
  letter: null,
  kind: 'mistake',
  note: null,
  ...over,
});
const withMarks = (verseMarks: ReportVerseMark[]) =>
  familyModel({ content: content({ ...QURAN_CONTENT, verseMarks }) });

describe('the kept typed book words in the v2 family PDF (docs/74 Phase 2)', () => {
  it('prints each word as «book، البيت n، half: word — kind» in Arabic-Indic numbers', () => {
    const html = versesHtml(withMarks([mark(), mark({ verse: 3, half: 0, letter: 'رِّ' })]));
    expect(html).toContain(TITLE);
    expect(html).toContain('تحفة الأطفال، البيت ١٢، العجز: كَرِّرَنَّهْ — خطأ');
    expect(html).toContain('تحفة الأطفال، البيت ٣، الصدر: كَرِّرَنَّهْ، الحرف رِّ — خطأ');
  });

  it('escapes the title, the word and the note', () => {
    const html = versesHtml(withMarks([mark({ book: '<i>', note: '<b>' })]));
    expect(html).not.toContain('<i>');
    expect(html).toContain('&lt;b&gt;');
  });

  it('no kept words, or a report from before typed books: no section', () => {
    expect(versesHtml(withMarks([]))).toBe('');
    expect(versesHtml(familyModel())).toBe('');
  });

  it('the page prints them after the book pages, and not for an absent lesson', () => {
    expect(familyHtml(withMarks([mark()]), STUB_ASSETS)).toContain(TITLE);
    const absent = familyHtml({ ...withMarks([mark()]), attendance: 'absent' }, STUB_ASSETS);
    expect(absent).not.toContain(TITLE);
  });
});
