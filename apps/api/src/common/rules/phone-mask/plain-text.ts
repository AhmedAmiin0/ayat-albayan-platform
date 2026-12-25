// A number is judged as the reader sees it. A phone copies a number with marks nobody sees
// (direction marks, joiners, soft hyphens) or draws its digits as keys, so the marks count as
// nothing.

/** One invisible mark, as a regular expression source. White space is none of them. */
export const INVISIBLE = '[\\p{Default_Ignorable_Code_Point}\\u20E3]';

const MARK = new RegExp(INVISIBLE, 'gu');
export const withoutMarks = (text: string): string => text.replace(MARK, '');

/** Arabic-Indic (U+0660) and Persian (U+06F0) zeros sit on a multiple of 16. */
const EASTERN_DIGIT = /[\u0660-\u0669\u06F0-\u06F9]/gu;
export const latinDigits = (text: string): string =>
  text.replace(EASTERN_DIGIT, (digit) => String(digit.charCodeAt(0) % 16));

/** The digits of a text, whatever their script. */
export const digitCount = (text: string): number => text.match(/\p{Nd}/gu)?.length ?? 0;

/** From seven digits on a run can be a phone: the shortest local number has seven. */
const FEWEST_DIGITS = 7;
export const isShort = (run: string): boolean => digitCount(run) < FEWEST_DIGITS;

const DASHES = /[\u2010-\u2015\u2043\u2212\uFE63\uFF0D\u0640]/gu;
/**
 * A run in one way of writing: latin digits, points and dashes, no mark, no bracket around it. From
 * right to left a backslash looks like a slash, so days are typed with it.
 */
export const plainRun = (run: string): string =>
  latinDigits(withoutMarks(run))
    .replace(DASHES, '-')
    .replace(/\\/gu, '/')
    .replace(/\u066B/gu, '.')
    .replace(/\u066A/gu, '%')
    .replace(/^\(|\)$/gu, '')
    .trim();
