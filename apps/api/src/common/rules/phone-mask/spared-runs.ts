import { isFileStamp } from './file-stamp';
import { isShort, plainRun } from './plain-text';
import {
  isCounted,
  isDays,
  isDaysAndCount,
  isHours,
  isMarksOrVerses,
  isOneRange,
  isPageRange,
  isTouching,
} from './run-lists';
import { outlineOf } from './run-outline';

// What looks like a number but is none. A run is spared only when the whole of it reads as a list
// of harmless pieces; in doubt it is masked. A price list is round prices only (each ends in 0,
// none starts with 0), so a phone passes as one only when it is cut into round groups.

const ROUND_PRICES = /^[1-9]\d{0,2}0(?:[\s\-/\p{Sc}]{1,3}[1-9]\d{0,2}0)+$/u;
const AMOUNT = /^[1-9]\d{0,5}\.\d{2}$/u;

type Rule = (text: string, shape: string) => boolean;

/** Told from a cut number by themselves, whatever stands on the next line. */
const LISTS: readonly Rule[] = [
  (_text, shape) => isMarksOrVerses(shape) || isHours(shape),
  isTouching,
  isCounted,
];
const HARMLESS: readonly Rule[] = [
  isDaysAndCount,
  ...LISTS,
  isFileStamp,
  (text) => ROUND_PRICES.test(text) || AMOUNT.test(text),
];

const DAYS: readonly Rule[] = [isDays];

const reads = (run: string, rules: readonly Rule[]): boolean => {
  const text = plainRun(run);
  const shape = outlineOf(text);
  return rules.some((rule) => rule(text, shape));
};

export const isSpared = (run: string): boolean => isShort(run) || reads(run, HARMLESS);

/** A line of a run that is harmless whatever stands on the next one. */
export const standsAlone = (line: string): boolean =>
  reads(line, isShort(line) ? DAYS : [...DAYS, ...LISTS]);

// What can stand over a count: the surer the count, the less it takes.

/** Anything harmless, or any one range. */
export const isListOrRange = (body: string): boolean =>
  reads(body, [...HARMLESS, (_text, shape) => isOneRange(shape)]);
/** No price, as two groups of digits soon read as one, and of the ranges only pages. */
export const isListOrPages = (body: string): boolean =>
  reads(body, [...DAYS, ...LISTS, (_text, shape) => isPageRange(shape)]);
const TWO_PIECES = /[a-z][^A-Za-z]+[a-z]/u;
export const isLongList = (body: string): boolean =>
  TWO_PIECES.test(outlineOf(plainRun(body))) && reads(body, LISTS);
