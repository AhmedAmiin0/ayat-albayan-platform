import { describe, expect, it } from 'vitest';
import { emptyContent, reportContentSchema, reportV2SubmitSchema } from '../../../reports';
import { reportWordMark, WORD_MARKS_MAX } from '..';

const MARK = { word: '2:255:3', kind: 'mistake', text: 'لَا' } as const;

describe('the kept word marks in a v2 report (docs/73)', () => {
  it('a report keeps each mark with its word text', () => {
    expect(reportWordMark.parse({ ...MARK, text: ' لَا ' })).toEqual(MARK);
  });

  it('refuses a mark without its text, an unknown kind or a word outside the mushaf', () => {
    expect(reportWordMark.safeParse({ ...MARK, text: ' ' }).success).toBe(false);
    expect(reportWordMark.safeParse({ ...MARK, kind: 'shade' }).success).toBe(false);
    expect(reportWordMark.safeParse({ ...MARK, word: '115:1:1' }).success).toBe(false);
  });

  it('the content carries them only when sent: older reports and an empty form stay as they were', () => {
    expect(emptyContent()).not.toHaveProperty('wordMarks');
    expect(reportContentSchema.parse({ wordMarks: [MARK] }).wordMarks).toEqual([MARK]);
  });

  it('a submit takes the kept marks, at most one save worth', () => {
    const body = { expectedVersion: 0, attendance: 'on_time', program: 'quran' } as const;
    const many = Array.from({ length: WORD_MARKS_MAX + 1 }, () => MARK);
    expect(reportV2SubmitSchema.safeParse({ ...body, content: { wordMarks: [MARK] } }).success).toBe(true);
    expect(reportV2SubmitSchema.safeParse({ ...body, content: { wordMarks: many } }).success).toBe(false);
  });
});
