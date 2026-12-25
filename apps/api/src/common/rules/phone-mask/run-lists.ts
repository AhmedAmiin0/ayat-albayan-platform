import { isShort } from './plain-text';
import { homeworkOutline, rangesOf, withoutDays } from './run-outline';

// The lists a harmless run can be, read from its outline (run-outline.ts): letters for its pieces
// and the signs between them. Every pattern reads a piece in one way only, or a long text that
// fails at its end would take minutes.

/** A piece that can be read as one of these letters. */
const as = (letters: string): string => `(?=[a-z]*[${letters}])[a-z]+`;
const SIGNS = '[^A-Za-z]+';
/** Signs with a blank, a new line or a bracket among them: looked for ahead, as « - » has two. */
const LOOSE = String.raw`(?=[^A-Za-z]*[\s(])[^A-Za-z]+`;
/** Its number in a list: «2- ». */
const NUMBERED = String.raw`(?:${as('o')}[-.)]\s{1,2})?`;
const listOf = (letters: string, more = '*'): string =>
  `${NUMBERED}${as(letters)}(?:${SIGNS}${NUMBERED}${as(letters)})${more}`;
const only = (...shape: readonly string[]): RegExp => new RegExp(`^(?:${shape.join('|')})$`, 'u');

/**
 * A full day is sure enough to stand beside anything harmless, or behind the bare number of an hour
 * or a lesson, «8 (27/12/2026)»; but a pair with a slash that is no day, 16/13, is a wrong day
 * there and no verse, so of the long ranges only one with a dash does (w alone), as 17-30 does (t).
 */
const BEFORE_DAY = `${as('l')}${LOOSE}(?=[a-z]*[dy])`;
const BEFORE_REST = String.raw`${as('l')}[-.)]?\s{1,2}(?![a-z]*[dy])`;
const BESIDE = `(?:${BEFORE_DAY}|${BEFORE_REST})?(?:${as('dysmckrg')}|w?t|w)`;
const DAYS = `${BESIDE}(?:${SIGNS}${BESIDE})*`;
/** Behind a blank two hours or a count; behind one sign only the copy number of a file. */
const COUNT = String.raw`${LOOSE}(?:${as('h')}[\s-]{1,3}${as('i')}|${as('n')})|[-_]${as('l')}`;
const DAYS_ALONE = only(DAYS);
const DAYS_AND_COUNT = only(`${DAYS}(?:${COUNT})?`);
/**
 * 2010-01-23 is also how an Egyptian number begins, so a day that starts with its year stands
 * beside another one only with a sign or a new line between, and beside no range that is not pages.
 */
const LIKE_A_NUMBER = /y[^\S\n]+y|(?<![a-z])[vuwr]+(?![a-z])/u;
/** A bare number or a long range says nothing by itself; the number of a line, «12- », is aside. */
const WEAK = /(?<![a-z])(?:w?t|w|[hilno]+)(?![a-z]|[-.)]\s)/u;
/** The same on a line below a phone, where 67 may be its end: only «2- » is aside. */
const LOOSE_END = /(?<![a-z])(?:w?t|w|(?![a-z]*o[a-z]*[-.)]\s)[hilno]+)(?![a-z])/u;
/** A day vouches for no more than is too short for a phone; a longer rest has to be sure. */
const vouches = (text: string, shape: string): boolean =>
  /[dy]/u.test(shape) && (!WEAK.test(shape) || isShort(withoutDays(text)));
const mayBeNumber = (shape: string): boolean => shape.includes('y') && LIKE_A_NUMBER.test(shape);

export const isDays = (text: string, shape: string): boolean =>
  DAYS_ALONE.test(shape) && vouches(text, shape) && !mayBeNumber(shape) && !LOOSE_END.test(shape);
export const isDaysAndCount = (text: string, shape: string): boolean =>
  DAYS_AND_COUNT.test(shape) && vouches(text, shape) && !mayBeNumber(shape);

const BRACKETS = String.raw`\)\s?\(`;
/** Marks, short ranges or verses, and any verses in brackets of their own: «(18/10) (36/12)». */
const LISTS = only(listOf('k'), listOf('ru', '+'), `${as('v')}(?:${BRACKETS}${as('v')})+`);
export const isMarksOrVerses = (shape: string): boolean => LISTS.test(shape);

/**
 * Hours, or days without a full year and the hours behind them; a bare hour needs its word. As
 * 10.30 is a day too, the hours begin behind the last piece that is none.
 */
const NO_HOUR = `(?![a-z]*c)${as('sm')}`;
const DAYS_AND_HOURS = `(?:${NUMBERED}${as('sm')}${SIGNS})*${NUMBERED}${NO_HOUR}${LOOSE}`;
const HOURS = only(listOf('c'), listOf('sm'), `${DAYS_AND_HOURS}${listOf('c')}`);
export const isHours = (shape: string): boolean => HOURS.test(shape);

const ONE_RANGE = only(as('w'));
export const isOneRange = (shape: string): boolean => ONE_RANGE.test(shape);
const PAGE_RANGE = only(as('g'));
export const isPageRange = (shape: string): boolean => PAGE_RANGE.test(shape);

const RANGES = only(listOf('w', '+'));
/** Each next range goes on where the last one ends, up or down: 1-20 21-40, 582-604 562-581. */
export const isTouching = (text: string, shape: string): boolean => {
  const ranges = RANGES.test(shape) ? rangesOf(text) : [];
  const touches = ranges.slice(1).map((next, i) => {
    const last = ranges[i] ?? next;
    return last.to + 1 === next.from || next.to + 1 === last.from;
  });
  return touches.length > 0 && touches.every(Boolean);
};

/** The number of its line, «1- », and how often it is read, «×5». */
const LINE = String.raw`(?:o\s?[-.)]\s{1,2})?`;
const TIMES = String.raw`(?:\s?×\s?[ol])?`;
const PART = `${LINE}(?:[rq]${TIMES}|[km])`;
const MARKED_PAGE = `[olb]${LOOSE}k`;
/** The sign of TIMES is no gap, or «×5. » would be read in two ways. */
const NEXT = `(?!\\s?×)${LOOSE}`;
const HOMEWORK = only(`${PART}(?:${NEXT}${PART})*`, `${MARKED_PAGE}(?:${LOOSE}${MARKED_PAGE})*`);
/** A range alone, two side by side, or pairs of digits all the way: 10/12 34-56. */
const CUT = /^[rq]$|[rq][^A-Za-z]+[rq]|m[^A-Za-z]+q|q[^A-Za-z]+m/u;
/**
 * A range stays beside a mark, a day with a slash or the number of its line: a dash in one piece
 * and a slash in the other is no way to cut a number.
 */
export const isHomework = (text: string): boolean => {
  const shape = homeworkOutline(text);
  return HOMEWORK.test(shape) && !CUT.test(shape);
};

/** A way to count, and how a list that counts so is written. */
interface Way {
  step: (last: number, next: number) => boolean;
  written: RegExp;
}
const WAYS: readonly Way[] = [
  /** On by one, and from twelve to one as hours go. */
  { step: (last, next) => next === last + 1 || (last === 12 && next === 1), written: /^\d/u },
  /** Down by one; single digits that go down are more like a number. */
  { step: (last, next) => next === last - 1, written: /^\d\d/u },
  /** Days of a month or parts of the Quran, from one digit up to 31 at most: 2 5 9 12 16. */
  { step: (last, next) => next > last, written: /^\d\D.*\D(?:[12]\d|3[01])$/su },
];

/** «1 2 3 4 5 6 7», «30 29 28 27» and «2 5 9 12 16». */
export const isCounted = (text: string): boolean => {
  const numbers = text.split(/\P{Nd}+/u);
  const plain = numbers.length > 2 && numbers.every((number) => /^[1-9]/u.test(number));
  const counts = ({ step, written }: Way): boolean =>
    written.test(text) &&
    numbers.slice(1).every((next, i) => step(Number(numbers[i]), Number(next)));
  return plain && WAYS.some(counts);
};
