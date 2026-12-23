import { describe, expect, it } from 'vitest';
import type { ReportVerseMark } from '../../../../reports';
import { verseMarkText } from '../verse-line';
import type { VerseLineText } from '../typed.types';

const TEXT: VerseLineText = {
  verse: '{book}، البيت {verse}، {half}: {word}',
  letter: '{word}، الحرف {letter}',
  kindLine: '{line} — {details}',
  halves: { sadr: 'الصدر', ajuz: 'العجز' },
  kinds: { mistake: 'خطأ', tajweed: 'تجويد', note: 'ملاحظة' },
  note: 'ملاحظة: {text}',
  separator: '، ',
};
const AR = new Intl.NumberFormat('ar-EG', { useGrouping: false });
const num = (n: number): string => AR.format(n);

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

describe('a kept typed book word as one report line (docs/74 Phase 2)', () => {
  it('reads as the doc writes it: book, verse, half, word, then the kind', () => {
    expect(verseMarkText(mark(), TEXT, num)).toBe('تحفة الأطفال، البيت ١٢، العجز: كَرِّرَنَّهْ — خطأ');
  });

  it('names the first half and a marked letter', () => {
    expect(verseMarkText(mark({ half: 0, letter: 'رِّ', kind: 'tajweed' }), TEXT, num)).toBe(
      'تحفة الأطفال، البيت ١٢، الصدر: كَرِّرَنَّهْ، الحرف رِّ — تجويد',
    );
  });

  it('a note mark shows its text instead of the bare kind; another kind adds it', () => {
    expect(verseMarkText(mark({ kind: 'note', note: 'أظهر' }), TEXT, num)).toMatch(
      /— ملاحظة: أظهر$/u,
    );
    expect(verseMarkText(mark({ note: 'أظهر' }), TEXT, num)).toMatch(/— خطأ، ملاحظة: أظهر$/u);
  });
});
