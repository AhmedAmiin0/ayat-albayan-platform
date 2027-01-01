import type { PlacePreview } from '@ab/schedule';
import { describe, expect, it } from 'vitest';
import { ApiError } from '../../../../core/http';
import { placeErrorText, placeLines } from '..';
import { coveredBy } from '../student-place';
import { WORDS } from './words';

const AT = '2027-02-01T14:00:00.000Z';
const left = (lessons_left: number, one = 0, remaining = 0) => ({
  ...{ lessons_left, lessons_total: 8, booked: { one, remaining }, early: false },
  starts_on: '2027-02-05',
});
const NO_FILES = { one: false, remaining: false };
const student = { name: 'ليان' };
const day = (date: string) => `<${date}>`;
const preview = (over: Partial<PlacePreview> = {}): PlacePreview => ({
  ...{ remaining: 5, owner: false, package: left(5), has_files: NO_FILES, family_told: true },
  ...over,
});
const all = { scope: 'remaining' as const, lessons: 5, counted: true };
const one = { ...all, scope: 'one' as const, lessons: 1 };

describe('placeLines: what the form says under its choices', () => {
  const add = (place: typeof all | typeof one, seen = preview()) =>
    placeLines(WORDS, { action: 'add', student, place, preview: seen }, day);

  it('names how many lessons the second choice covers, and those to come', () => {
    expect(add(all).cover).toBe('5 few, later');
    expect(add(one).cover).toBeNull();
  });

  it('enough lessons left is a plain line', () => {
    expect(add(all).money).toEqual({ text: 'left 5, booked 0', warns: false });
  });

  it('what is booked already is taken off: seven left, seven booked, is none for a new one', () => {
    const held = preview({ package: left(7, 7, 2) });
    expect(add(one, held).money).toEqual({ text: 'short 7, booked 7', warns: true });
    expect(add(all, held).money).toEqual({ text: 'left 7, booked 2', warns: false });
  });

  it("a lesson before the package's first day warns while the place counts", () => {
    const held = preview({ package: { ...left(7), early: true } });
    expect(add(one, held).early).toBe('starts <2027-02-05>');
    expect(add({ ...one, counted: false }, held).early).toBeNull();
    expect(add(one).early).toBeNull();
  });

  it('says what neither family can do, and that files of the picked lessons are seen', () => {
    const files = preview({ has_files: { one: false, remaining: true } });
    expect(add(one, files).notes).toEqual(['limits']);
    expect(add(all, files).notes).toEqual(['limits', 'files']);
  });

  it('fewer than the lessons picked, or none, warns', () => {
    const money = (n: number, place: typeof all | typeof one) =>
      add(place, preview({ package: left(n) })).money;
    expect(money(4, all)).toEqual({ text: 'short 4, booked 0', warns: true });
    expect(money(0, one)).toEqual({ text: 'short 0, booked 0', warns: true });
    expect(money(-2, one)).toEqual({ text: 'short 0, booked 0', warns: true });
  });

  it('no running package warns; a place that does not count says nothing of it', () => {
    const none = preview({ package: null });
    expect(add(one, none).money).toEqual({ text: 'none', warns: true });
    expect(add({ ...all, counted: false }, none).money).toBeNull();
  });

  it('the added family is told while the confirmation is on; nobody when one leaves', () => {
    expect(add(one).told).toBe('told');
    expect(add(one, preview({ family_told: false })).told).toBe('not told');
    const leave = placeLines(
      WORDS,
      { action: 'remove', student, place: all, preview: preview() },
      day,
    );
    expect(leave).toEqual({
      ...{ money: null, early: null, notes: [], owner: null },
      ...{ told: 'tell them', cover: '5 few, later' },
    });
  });

  it('the student whose package the rule carries: why there is no second choice', () => {
    const asked = { student, place: one, preview: preview({ owner: true, remaining: null }) };
    expect(placeLines(WORDS, { ...asked, action: 'remove' }, day).owner).toBe('ليان stays, ليان');
    expect(placeLines(WORDS, { ...asked, action: 'add' }, day).owner).toBeNull();
  });
});

describe('coveredBy: the lessons of a choice', () => {
  const on = { on_lesson: true };
  it('one, or all the remaining ones of a running rule', () => {
    const covered = (scope: 'one' | 'remaining', over: Partial<PlacePreview> = {}) =>
      coveredBy(preview(over), { scope, student: on });
    expect(covered('remaining')).toEqual({ canRepeat: true, scope: 'remaining', lessons: 5 });
    expect(covered('one')).toEqual({ canRepeat: true, scope: 'one', lessons: 1 });
    const alone = { canRepeat: false, scope: 'one', lessons: 1 };
    expect(covered('remaining', { remaining: null })).toEqual(alone);
  });

  it('a student on the weekly rule alone leaves the rest, also when none holds them', () => {
    const student = { on_lesson: false };
    const covered = coveredBy(preview({ remaining: 0 }), { scope: 'one', student });
    expect(covered).toEqual({ canRepeat: false, scope: 'remaining', lessons: 0 });
    const place = { ...covered, counted: true };
    const asked = { action: 'remove', student: { name: 'ليان' }, place } as const;
    expect(placeLines(WORDS, { ...asked, preview: preview() }, day).cover).toBe('rule only');
  });
});

describe('placeErrorText', () => {
  const texts = {
    ...{ words: WORDS, fallback: 'failed', when: (at: string) => `<${at}>` },
    ...{ lessonAt: AT, scope: 'remaining' as const },
  };
  const clash = { kind: 'student_busy', startsAt: AT, endsAt: AT };

  it('a clash names its time, without one the plain text', () => {
    const named = new ApiError(409, { code: 'student_clash', conflicts: [clash] });
    expect(placeErrorText(named, texts)).toBe(`busy at <${AT}>`);
    expect(placeErrorText(new ApiError(409, { code: 'student_clash' }), texts)).toBe('busy');
  });

  it('«this lesson only» is advised for a later clash of the second choice alone', () => {
    const later = { ...clash, startsAt: '2027-02-08T14:00:00.000Z' };
    const error = new ApiError(409, { code: 'student_clash', conflicts: [later] });
    const text = `busy at <${later.startsAt}>`;
    expect(placeErrorText(error, texts)).toBe(`${text}, this one only`);
    expect(placeErrorText(error, { ...texts, scope: 'one' })).toBe(text);
  });

  it('the last student: names the lesson to cancel first', () => {
    const named = new ApiError(409, { code: 'last_student', startsAt: AT });
    expect(placeErrorText(named, texts)).toBe(`alone at <${AT}>`);
  });

  it('a known code has its text, anything else the general one', () => {
    expect(placeErrorText(new ApiError(409, { code: 'last_student' }), texts)).toBe('last');
    expect(placeErrorText(new ApiError(500), texts)).toBe('failed');
    expect(placeErrorText(new Error('offline'), texts)).toBe('failed');
  });
});
