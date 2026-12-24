import { isCalendarDay, isDayRange } from './calendar-day';
import { digitCount, latinDigits, withoutMarks } from './plain-text';

// What looks like a number but is none: only these shapes are spared, and in doubt a run is
// masked. A price list is round prices only (each ends in 0, none starts with 0), so a phone
// passes as one only when it is cut into round groups.

/** From seven digits on a run can be a phone: the shortest local number has seven. */
const FEWEST_DIGITS = 7;
const ROUND_PRICES = /^[1-9]\d{0,2}0(?:[\s\-/]{1,3}[1-9]\d{0,2}0)+$/u;
const AMOUNT = /^[1-9]\d{0,5}\.\d{2}$/u;

const DASHES = /[\u2010-\u2015\u2212]/gu;
/** The run as it is read: latin digits, one kind of dash, no marks and no opening bracket. */
const plain = (run: string): string =>
  latinDigits(withoutMarks(run)).replace(DASHES, '-').replace(/^\(/u, '');

const HARMLESS: readonly ((text: string) => boolean)[] = [
  (text) => digitCount(text) < FEWEST_DIGITS,
  isCalendarDay,
  isDayRange,
  (text) => ROUND_PRICES.test(text),
  (text) => AMOUNT.test(text),
];

export const isSpared = (run: string): boolean => {
  const text = plain(run);
  return HARMLESS.some((harmless) => harmless(text));
};
