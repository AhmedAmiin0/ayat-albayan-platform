// A number is judged as the reader sees it. A phone copies a number with marks nobody sees
// (direction marks, joiners, soft hyphens), so the marks count as nothing.

/** One invisible mark, as a regular expression source. White space is none of them. */
export const INVISIBLE = '[\\u00AD\\u061C\\u200B-\\u200F\\u202A-\\u202E\\u2060-\\u2069\\uFEFF]';

const MARK = new RegExp(INVISIBLE, 'gu');
export const withoutMarks = (text: string): string => text.replace(MARK, '');

/** Arabic-Indic (U+0660) and Persian (U+06F0) zeros sit on a multiple of 16. */
const EASTERN_DIGIT = /[\u0660-\u0669\u06F0-\u06F9]/gu;
export const latinDigits = (text: string): string =>
  text.replace(EASTERN_DIGIT, (d) => String((d.codePointAt(0) ?? 0) % 16));

/** The digits of a text, whatever their script. */
export const digitCount = (text: string): number => text.match(/\p{Nd}/gu)?.length ?? 0;
