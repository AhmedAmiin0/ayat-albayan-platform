import { emptyContent } from '@ab/shared';
import { type LessonWordMark, type MushafPage } from '@ab/shared/mushaf';
import { describe, expect, it } from 'vitest';
import {
  byAyah,
  marksOfStudent,
  pagesOfMarks,
  withKeptMarks,
  withoutMark,
  withText,
} from '../report-marks';

const S1 = '51000000-0000-4000-8000-000000000001';
const S2 = '51000000-0000-4000-8000-000000000002';
const stored = (word: string, kind: LessonWordMark['kind'], student = S1): LessonWordMark => ({
  word,
  kind,
  student_id: student,
});

const PAGE_42: MushafPage = {
  v: 1,
  p: 42,
  b: [{ t: 'ayah', s: 2, a: 255, w: ['ٱللَّهُ', 'لَآ', 'إِلَٰهَ'] }],
};

describe('the report form’s marks (docs/73)', () => {
  it('keeps the student’s own marks, in mushaf order', () => {
    const list = [stored('2:255:3', 'note'), stored('1:1:1', 'mistake', S2), stored('2:255:1', 'mistake')];
    expect(marksOfStudent(list, S1).map((m) => m.word)).toEqual(['2:255:1', '2:255:3']);
  });

  it('names each page the marks sit on, once', () => {
    expect(pagesOfMarks([stored('2:255:1', 'note'), stored('2:255:3', 'note'), stored('1:1:1', 'note')])).toEqual([
      42, 1,
    ]);
  });

  it('reads each word’s text from its page; a word not on a loaded page has no text', () => {
    const marks = [stored('2:255:2', 'mistake'), stored('3:1:1', 'note')];
    expect(withText(marks, [PAGE_42])).toEqual([
      { word: '2:255:2', kind: 'mistake', text: 'لَآ' },
      { word: '3:1:1', kind: 'note' },
    ]);
  });

  it('groups the kept marks by ayah', () => {
    const kept = withText([stored('2:255:1', 'mistake'), stored('2:255:3', 'note')], [PAGE_42]);
    expect(byAyah(kept)).toEqual([{ surah: 2, ayah: 255, marks: kept }]);
  });

  it('removes one mark from what is sent, leaving the others', () => {
    const kept = withText([stored('2:255:1', 'mistake'), stored('2:255:1', 'note')], [PAGE_42]);
    expect(withoutMark(kept, { word: '2:255:1', kind: 'mistake' })).toEqual([kept[1]]);
  });
});

describe('withKeptMarks: the form pre-fills once, then keeps what the teacher left', () => {
  const kept = [{ word: '2:255:1', kind: 'mistake', text: 'ٱللَّهُ' }] as const;
  const content = emptyContent();

  it('fills an untouched form with the stored marks', () => {
    expect(withKeptMarks(content, [...kept]).wordMarks).toEqual(kept);
  });

  it('keeps the form as it is when nothing is stored or loaded yet', () => {
    expect(withKeptMarks(content, [])).toBe(content);
    expect(withKeptMarks(content, undefined)).toBe(content);
  });

  it('never refills marks the teacher removed, even all of them', () => {
    const cleared = { ...content, wordMarks: [] };
    expect(withKeptMarks(cleared, [...kept])).toBe(cleared);
  });
});
