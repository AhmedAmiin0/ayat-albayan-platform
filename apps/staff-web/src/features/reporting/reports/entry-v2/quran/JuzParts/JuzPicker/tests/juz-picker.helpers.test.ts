import { addJuzParts, emptyContent } from '@ab/shared';
import { describe, expect, it } from 'vitest';
import {
  juzChoices,
  toggleJuz,
} from '@/features/reporting/reports/entry-v2/quran/JuzParts/JuzPicker/juz-picker.helpers';

const content = addJuzParts(emptyContent(), { kind: 'revision', juz: [30, 1] });

describe('juz picker choices', () => {
  it('lists the 30 juz in order with their names', () => {
    const choices = juzChoices(content, { kind: 'new', picked: [] });
    expect(choices).toHaveLength(30);
    expect(choices[0]).toEqual({ juz: 1, name: 'الم', onTrack: false, on: false });
    expect(choices[29]).toMatchObject({ juz: 30, name: 'عم' });
  });

  it('marks a juz this track already has, not one only another track has', () => {
    const revision = juzChoices(content, { kind: 'revision', picked: [] });
    expect(revision.filter((c) => c.onTrack).map((c) => c.juz)).toEqual([1, 30]);
    expect(juzChoices(content, { kind: 'new', picked: [] }).some((c) => c.onTrack)).toBe(false);
  });

  it('marks the ticked juz', () => {
    const choices = juzChoices(content, { kind: 'new', picked: [5, 2] });
    expect(choices.filter((c) => c.on).map((c) => c.juz)).toEqual([2, 5]);
  });
});

describe('toggleJuz', () => {
  it('keeps the tap order and a second tap unticks', () => {
    expect(toggleJuz(toggleJuz([], 30), 29)).toEqual([30, 29]);
    expect(toggleJuz([30, 29], 30)).toEqual([29]);
  });
});
