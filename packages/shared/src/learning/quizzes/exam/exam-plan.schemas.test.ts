import { describe, expect, it } from 'vitest';
import { examPlan } from '.';
import { aScheme } from '../testing';

const plan = {
  part: { by: 'words', text: 'الوحدة الثالثة' },
  count: 3,
  place_length: 'half_page',
  scheme: aScheme().build(),
};
const range = { surah: 78, from: 1, to: 40 };

describe('examPlan', () => {
  it('hears a part of the mushaf or one in the words of the teacher', () => {
    expect(examPlan.safeParse(plan).success).toBe(true);
    expect(examPlan.safeParse({ ...plan, part: { by: 'ayahs', ranges: [range] } }).success).toBe(
      true,
    );
    expect(examPlan.safeParse({ ...plan, part: { by: 'ayahs', ranges: [] } }).success).toBe(false);
    expect(examPlan.safeParse({ ...plan, part: { by: 'words', text: ' ' } }).success).toBe(false);
  });

  it('has one to five places', () => {
    const counts = [0, 1, 5, 6].map((count) => examPlan.safeParse({ ...plan, count }).success);
    expect(counts).toEqual([false, true, true, false]);
  });

  it('says how long a place was, so an old exam still reads right after that changes', () => {
    expect(examPlan.safeParse({ ...plan, place_length: undefined }).success).toBe(false);
    expect(examPlan.safeParse({ ...plan, place_length: 'page' }).success).toBe(false);
  });
});
