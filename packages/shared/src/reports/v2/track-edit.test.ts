import { describe, expect, it } from 'vitest';
import { emptyContent, MAX_SEGMENTS } from './content';
import { placeRange, placeRanges, withTrackNote } from './track-edit';

const range = { surah: 67, from: 1, to: 15 };
const two = [
  { surah: 112, from: 1, to: 4 },
  { surah: 113, from: 1, to: 5 },
];

describe('track edits', () => {
  it('placeRange adds a part, then moves it keeping its grade', () => {
    const added = placeRange(emptyContent(), { kind: 'new', index: -1, range });
    expect(added.segments).toEqual([{ kind: 'new', ...range, grade: null }]);
    const graded = { ...added, segments: [{ ...range, kind: 'new' as const, grade: 'good' as const }] };
    const moved = placeRange(graded, { kind: 'new', index: 0, range: { surah: 67, from: 16, to: 22 } });
    expect(moved.segments).toEqual([{ kind: 'new', surah: 67, from: 16, to: 22, grade: 'good' }]);
  });

  it('placeRanges adds one part per surah; an existing part takes the first, the rest are added', () => {
    const added = placeRanges(emptyContent(), { kind: 'new', index: -1, ranges: two });
    expect(added.segments.map((x) => [x.kind, x.surah, x.grade])).toEqual([
      ['new', 112, null],
      ['new', 113, null],
    ]);
    const graded = { ...added, segments: added.segments.map((x) => ({ ...x, grade: 'good' as const })) };
    const moved = placeRanges(graded, { kind: 'new', index: 1, ranges: [{ surah: 1, from: 1, to: 7 }, ...two] });
    expect(moved.segments.map((x) => [x.surah, x.grade])).toEqual([
      [112, 'good'],
      [1, 'good'],
      [112, null],
      [113, null],
    ]);
    expect(placeRanges(added, { kind: 'new', index: 0, ranges: [] })).toBe(added);
  });

  it('placeRanges stops at MAX_SEGMENTS', () => {
    const many = Array.from({ length: MAX_SEGMENTS + 3 }, () => ({ surah: 1, from: 1, to: 7 }));
    const out = placeRanges(emptyContent(), { kind: 'revision', index: -1, ranges: many });
    expect(out.segments).toHaveLength(MAX_SEGMENTS);
  });

  it('withTrackNote sets one track’s note and leaves the others', () => {
    const noted = withTrackNote(emptyContent(), { kind: 'new', text: 'من الآية ١' });
    expect(noted.notes).toEqual({ recited: null, new: 'من الآية ١', revision: null });
  });
});
