import { describe, expect, it } from 'vitest';
import { diffRanges, diffSegments } from './highlight-diff';

// R-STU-03 duplicate dialog: underline only the letter that differs (docs/07 §14.2).
describe('diffRanges', () => {
  it.each([
    ['سهيلة', 'سهيله', [{ start: 4, end: 5 }]],
    ['سهيله', 'سهيلة', [{ start: 4, end: 5 }]],
    ['أحمد', 'احمد', [{ start: 0, end: 1 }]],
    ['إيمان', 'ايمان', [{ start: 0, end: 1 }]],
    ['آمنة', 'امنه', [{ start: 0, end: 1 }, { start: 3, end: 4 }]],
    ['جودى', 'جودي', [{ start: 3, end: 4 }]],
    ['مؤمن', 'مومن', [{ start: 1, end: 2 }]],
  ])('%s vs %s', (text, other, ranges) => {
    expect(diffRanges(text, other)).toEqual(ranges);
  });

  it('identical names and tashkeel-only differences have no ranges', () => {
    expect(diffRanges('سهيلة محمد', 'سهيلة محمد')).toEqual([]);
    expect(diffRanges('مُحَمَّد', 'محمد')).toEqual([]);
    expect(diffRanges('عبـــدالله', 'عبدالله')).toEqual([]);
  });

  it('ranges count code points, so a letter outside the BMP is one position', () => {
    expect(diffRanges('𝐀سهيلة', 'سهيله')).toEqual([
      { start: 0, end: 1 },
      { start: 5, end: 6 },
    ]);
  });

  it('marks on a differing letter ride along with it', () => {
    expect(diffRanges('فاطمةُ', 'فاطمه')).toEqual([{ start: 4, end: 6 }]);
  });

  it('extra words are differing runs; spaces are never highlighted', () => {
    expect(diffRanges('جود وسهيله', 'سهيلة')).toEqual([
      { start: 0, end: 3 },
      { start: 4, end: 5 },
      { start: 9, end: 10 },
    ]);
  });

  it('merges adjacent differing letters into one range', () => {
    expect(diffRanges('سهيلةة', 'سهيل')).toEqual([{ start: 4, end: 6 }]);
  });
});

describe('diffSegments', () => {
  it('splits the raw name into ordered runs that rejoin to the original', () => {
    const segs = diffSegments('سهيلة محمد', 'سهيله محمد');
    expect(segs).toEqual([
      { text: 'سهيل', diff: false },
      { text: 'ة', diff: true },
      { text: ' محمد', diff: false },
    ]);
    expect(segs.map((s) => s.text).join('')).toBe('سهيلة محمد');
  });

  it('returns one plain run when nothing differs, none for an empty name', () => {
    expect(diffSegments('سهيلة', 'سهيلة')).toEqual([{ text: 'سهيلة', diff: false }]);
    expect(diffSegments('', 'سهيلة')).toEqual([]);
  });
});

/** The longest common subsequence by its definition, too slow for a name but plainly right. */
function common(a: string, b: string): number {
  if (a === '' || b === '') return 0;
  const [x, y] = [a.slice(1), b.slice(1)];
  const same = a.codePointAt(0) === b.codePointAt(0);
  return same ? 1 + common(x, y) : Math.max(common(x, b), common(a, y));
}

const LETTERS = ['ب', 'س', 'م'];
const words = (length: number): string[] =>
  length === 0 ? [''] : words(length - 1).flatMap((w) => LETTERS.map((l) => w + l));

describe('the letters two names share', () => {
  it('marks as few letters as possible, for every pair of short names', () => {
    const names = [...words(2), ...words(3), 'بسمبس', 'مسبمس', 'سسبمبس'];
    const marked = (a: string, b: string): number =>
      diffRanges(a, b).reduce((sum, r) => sum + r.end - r.start, 0);
    const wrong = names.flatMap((a) =>
      names.filter((b) => marked(a, b) !== a.length - common(a, b)).map((b) => `${a} / ${b}`),
    );
    expect(wrong).toEqual([]);
  });

  it('keeps every letter in place, and no empty piece', () => {
    expect(diffSegments('بسم', 'سم')).toEqual([
      { text: 'ب', diff: true },
      { text: 'سم', diff: false },
    ]);
    expect(diffSegments('بمسم', 'سم')).toEqual([
      { text: 'بم', diff: true },
      { text: 'سم', diff: false },
    ]);
  });

  it('a space lines up with a space and never counts as a difference', () => {
    expect(diffRanges('ب س', 'م س')).toEqual([{ start: 0, end: 1 }]);
    expect(diffRanges('ب س', 'بس')).toEqual([]);
  });
});
