import { INVISIBLE, withoutMarks } from './plain-text';
import { isSpared } from './spared-runs';

// Teachers never see a family's phone (docs/72 Part 7 item 6): a family may name a file after a
// number or type one, so what a teacher reads loses every run of 7 or more digits of any script,
// after a + or a bracket, cut by up to three separators between two digits.
// One pattern, read left to right: a clock and a day are taken first, so that a number beside
// them is judged alone. A day counts only when no digit follows it, or a clock does.

export const PHONE_MASK = '•••';

const DIGIT = '\\p{Nd}';
const MARKS = `${INVISIBLE}*`;
const SEPARATOR = '[\\p{White_Space}._\\-/()+\\u2010-\\u2015\\u2212]';
/** Separators and marks share no sign: one that is both makes a long text take minutes. */
const GAP = `${MARKS}(?:${SEPARATOR}${MARKS}){0,3}`;

const CLOCK = `(?<!${DIGIT})${DIGIT}{1,2}:${DIGIT}{2}(?!${DIGIT})`;

const cut = (sign: string): string => `${MARKS}${sign}${MARKS}`;
const YEAR = `${DIGIT}{4}`;
const PART = `${DIGIT}{1,2}`;
const YEAR_FIRST = `${YEAR}${cut('(?<first>[./-])')}${PART}${cut('\\k<first>')}${PART}`;
const YEAR_LAST = `${PART}${cut('(?<last>[./-])')}${PART}${cut('\\k<last>')}${YEAR}`;
const DAY_ENDS = `(?=${GAP}${CLOCK}|(?!${GAP}${DIGIT}))`;
const DAY = `(?<!${DIGIT})\\(?(?:${YEAR_FIRST}|${YEAR_LAST})${DAY_ENDS}`;

const RUN = `[+(]{0,2}${DIGIT}(?:${GAP}${DIGIT}){6,}`;

const RUNS = new RegExp(`${CLOCK}|${DAY}|${RUN}`, 'gu');

export const maskPhones = (text: string): string =>
  text.replace(RUNS, (run) => (isSpared(run) ? run : PHONE_MASK));

/** The phone-like runs of a text. */
export const phonesIn = (text: string): string[] =>
  [...text.matchAll(RUNS)].map(([run]) => run).filter((run) => !isSpared(run));

export const hasPhone = (text: string): boolean => phonesIn(text).length > 0;

/** A text that is nothing but one number, such as a contact saved under its phone. */
export const isPhoneOnly = (text: string): boolean =>
  maskPhones(withoutMarks(text).trim()) === PHONE_MASK;
