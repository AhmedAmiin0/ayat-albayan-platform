import { emptyContent, MAX_SEGMENTS, type MemoryView } from '@ab/shared';
import { describe, expect, it } from 'vitest';
import {
  clampRange,
  overCap,
  pickedRanges,
  pickTarget,
  surahRoom,
  surahStart,
  toggleSurah,
} from './picker-state';

const memory: MemoryView = {
  last: {
    recited: null,
    new: { surah: 67, from: 1, to: 15 },
    revision: { surah: 114, from: 1, to: 6 },
  },
  recent_surahs: [67, 68],
};

describe('picker state (surah / ayah range)', () => {
  it('a new part opens right after the last saved range, and says from which ayah', () => {
    expect(pickTarget(emptyContent(), { kind: 'new', index: -1, memory })).toEqual({
      kind: 'new',
      index: -1,
      start: { surah: 67, from: 16, to: 30 },
      after: 15,
    });
  });

  it('no history (or after الناس): nothing picked', () => {
    expect(pickTarget(emptyContent(), { kind: 'recited', index: -1, memory }).start).toBeNull();
    expect(pickTarget(emptyContent(), { kind: 'revision', index: -1, memory })).toMatchObject({ start: null, after: null });
    expect(pickTarget(emptyContent(), { kind: 'new', index: -1, memory: null }).start).toBeNull();
  });

  it('an existing part opens on its own range', () => {
    const content = { ...emptyContent(), segments: [{ kind: 'new' as const, surah: 68, from: 1, to: 5, grade: null }] };
    expect(pickTarget(content, { kind: 'new', index: 0, memory })).toEqual({
      kind: 'new',
      index: 0,
      start: { surah: 68, from: 1, to: 5 },
      after: null,
    });
  });

  it('a picked surah is the whole surah; the one already picked keeps its range', () => {
    expect(surahStart(null, 67)).toEqual({ surah: 67, from: 1, to: 30 });
    expect(surahStart({ surah: 67, from: 16, to: 22 }, 67)).toEqual({
      surah: 67,
      from: 16,
      to: 22,
    });
    expect(surahStart({ surah: 67, from: 16, to: 22 }, 112)).toEqual({
      surah: 112,
      from: 1,
      to: 4,
    });
  });

  it('another part of a track continues after today’s last part, not the history', () => {
    const content = { ...emptyContent(), segments: [{ kind: 'new' as const, surah: 67, from: 16, to: 22, grade: null }] };
    expect(pickTarget(content, { kind: 'new', index: -1, memory })).toMatchObject({ start: { surah: 67, from: 23, to: 29 }, after: 22 });
  });

  it('keeps the range inside the surah, from ≤ to', () => {
    const r = { surah: 67, from: 16, to: 22 };
    expect(clampRange(r, { from: 0 })).toEqual({ surah: 67, from: 1, to: 22 });
    expect(clampRange(r, { from: 25 })).toEqual({ surah: 67, from: 25, to: 25 });
    expect(clampRange(r, { to: 99 })).toEqual({ surah: 67, from: 16, to: 30 });
    expect(clampRange(r, { to: 10 })).toEqual({ surah: 67, from: 10, to: 10 });
    expect(clampRange(r, {})).toBe(r);
  });
});

describe('multi-select', () => {
  it('toggleSurah keeps the tap order and a second tap unpicks', () => {
    expect(toggleSurah(toggleSurah([], 114), 113)).toEqual([114, 113]);
    expect(toggleSurah([114, 113], 114)).toEqual([113]);
  });

  it('one picked surah keeps its narrowed range; several take whole surahs; none gives none', () => {
    const narrowed = { surah: 67, from: 5, to: 9 };
    expect(pickedRanges([67], narrowed)).toEqual([narrowed]);
    expect(pickedRanges([112, 114], null)).toEqual([
      { surah: 112, from: 1, to: 4 },
      { surah: 114, from: 1, to: 6 },
    ]);
    expect(pickedRanges([], null)).toEqual([]);
  });
});

describe('room for the picked surahs', () => {
  const part = { kind: 'new' as const, surah: 68, from: 1, to: 5, grade: null };
  const full = { ...emptyContent(), segments: Array.from({ length: MAX_SEGMENTS }, () => part) };

  it('a new part fills the free parts; an edited part also takes its own place', () => {
    expect(surahRoom(emptyContent(), -1)).toBe(MAX_SEGMENTS);
    expect(surahRoom(full, 0)).toBe(1);
    expect(surahRoom({ ...emptyContent(), segments: [part] }, 0)).toBe(MAX_SEGMENTS);
  });

  it('says how many fit only when more are picked than the room', () => {
    expect(overCap(3, 3)).toBeNull();
    expect(overCap(0, 0)).toBeNull();
    expect(overCap(4, 3)).toBe(3);
    expect(overCap(2, 0)).toBe(0);
  });
});
