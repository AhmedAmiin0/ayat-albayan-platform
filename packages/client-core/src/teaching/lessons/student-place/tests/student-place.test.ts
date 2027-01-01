import type { PlacePreview } from '@ab/schedule';
import { describe, expect, it } from 'vitest';
import { ApiError } from '../../../../core/http';
import { placeErrorText, placeLines } from '..';
import { WORDS } from './words';

const AT = '2027-02-01T14:00:00.000Z';
const left = (lessons_left: number) => ({ lessons_left, lessons_total: 8 });
const preview = (over: Partial<PlacePreview> = {}): PlacePreview => ({
  ...{ remaining: 5, package: left(5), family_told: true },
  ...over,
});
const all = { scope: 'remaining' as const, lessons: 5, counted: true };
const one = { ...all, scope: 'one' as const, lessons: 1 };

describe('placeLines: what the form says under its choices', () => {
  const add = (place: typeof all | typeof one, seen = preview()) =>
    placeLines(WORDS, { action: 'add', place, preview: seen });

  it('names how many lessons the second choice covers, and those to come', () => {
    expect(add(all).cover).toBe('5 few, later');
    expect(add(one).cover).toBeNull();
  });

  it('enough lessons left is a plain line', () => {
    expect(add(all).money).toEqual({ text: 'left 5 of 8', warns: false });
  });

  it('fewer than the lessons picked, or none, warns', () => {
    const money = (n: number, place: typeof all | typeof one) =>
      add(place, preview({ package: left(n) })).money;
    expect(money(4, all)).toEqual({ text: 'short 4 of 8', warns: true });
    expect(money(0, one)).toEqual({ text: 'short 0 of 8', warns: true });
    expect(money(-2, one)).toEqual({ text: 'short 0 of 8', warns: true });
  });

  it('no running package warns; a place that does not count says nothing of it', () => {
    const none = preview({ package: null });
    expect(add(one, none).money).toEqual({ text: 'none', warns: true });
    expect(add({ ...all, counted: false }, none).money).toBeNull();
  });

  it('the added family is told while the confirmation is on; nobody when one leaves', () => {
    expect(add(one).told).toBe('told');
    expect(add(one, preview({ family_told: false })).told).toBe('not told');
    const leave = placeLines(WORDS, { action: 'remove', place: all, preview: preview() });
    expect(leave).toMatchObject({ money: null, told: 'tell them', cover: '5 few, later' });
  });
});

describe('placeErrorText', () => {
  const texts = { words: WORDS, fallback: 'failed', when: (at: string) => `<${at}>` };
  const clash = { kind: 'student_busy', startsAt: AT, endsAt: AT };

  it('a clash names its time, without one the plain text', () => {
    const named = new ApiError(409, { code: 'student_clash', conflicts: [clash] });
    expect(placeErrorText(named, texts)).toBe(`busy at <${AT}>`);
    expect(placeErrorText(new ApiError(409, { code: 'student_clash' }), texts)).toBe('busy');
  });

  it('a known code has its text, anything else the general one', () => {
    expect(placeErrorText(new ApiError(409, { code: 'last_student' }), texts)).toBe('last');
    expect(placeErrorText(new ApiError(500), texts)).toBe('failed');
    expect(placeErrorText(new Error('offline'), texts)).toBe('failed');
  });
});
