import { MARK_KINDS } from '@ab/shared';
import { MUSHAF_SYNC_MAX_BYTES, mushafMessage } from '@ab/shared/mushaf';
import { describe, expect, it } from 'vitest';
import { aMushafState } from '../../testing/mushaf-state.builder';
import { initialMushafState } from '../mushaf-state';
import { mergeSync, syncMessages } from '../mushaf-sync';
import type { MushafState } from '../mushaf.types';

const bytes = (value: unknown): number => new TextEncoder().encode(JSON.stringify(value)).length;

/** `n` marks spread over Al-Baqarah's long ayat, every kind, plus a few shades. */
function busy(n: number): MushafState {
  let builder = aMushafState().opened(40).following().studentsAllowed();
  for (let i = 0; i < n; i++) {
    builder = builder.marked(
      `2:${(i % 280) + 2}:${Math.floor(i / 280) + 1}`,
      MARK_KINDS[i % 3] ?? 'note',
    );
  }
  return builder.shaded('2:255').shaded('2:256').build();
}

describe('mushaf sync chunks', () => {
  it('sends one first chunk for an empty page', () => {
    const [only, ...rest] = syncMessages(initialMushafState(3));
    expect(rest).toEqual([]);
    expect(only).toEqual({
      t: 'sync',
      first: true,
      on: false,
      p: 3,
      f: false,
      st: false,
      m: [],
      sh: [],
    });
  });

  it('keeps every chunk within the budget and valid, only the first marked first', () => {
    const chunks = syncMessages(busy(1200));
    expect(chunks.length).toBeGreaterThan(1);
    chunks.forEach((c, i) => {
      expect(bytes(c)).toBeLessThanOrEqual(MUSHAF_SYNC_MAX_BYTES);
      expect(mushafMessage.safeParse(c).success).toBe(true);
      expect(c.first).toBe(i === 0);
    });
  });

  it('packs tightly against a small budget', () => {
    const chunks = syncMessages(busy(50), 400);
    chunks.forEach((c) => expect(bytes(c)).toBeLessThanOrEqual(400));
    expect(chunks.length).toBeGreaterThan(3);
    expect(chunks.slice(0, -1).every((c) => bytes(c) > 300)).toBe(true);
  });

  it('lists marks in mushaf order', () => {
    const state = aMushafState().marked('2:10:1', 'note').marked('2:2:5', 'note').build();
    expect(syncMessages(state)[0]?.m.map(([w]) => w)).toEqual(['2:2:5', '2:10:1']);
  });

  it('200 marks fit in one chunk and rebuild the same page', () => {
    const teacher = busy(200);
    const chunks = syncMessages(teacher);
    expect(chunks).toHaveLength(1);
    const joined = chunks.reduce(mergeSync, aMushafState().marked('9:1:1', 'note').build());
    expect(joined.marks).toEqual(teacher.marks);
    expect(joined.shades).toEqual(teacher.shades);
    expect(joined).toMatchObject({ open: true, page: 40, follow: true, studentPerm: true });
  });

  it('many chunks rebuild the same page', () => {
    const teacher = busy(1500);
    const joined = syncMessages(teacher, 2000).reduce(mergeSync, initialMushafState());
    expect(joined.marks).toEqual(teacher.marks);
  });
});
