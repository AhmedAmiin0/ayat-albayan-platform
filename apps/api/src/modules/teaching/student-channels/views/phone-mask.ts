// Teachers never see a family's phone (docs/72 Part 7 item 6): a family may name a file after a
// number or type one, so names, file names and texts shown to a teacher lose every run of 8 or
// more digits (Latin, Arabic-Indic or Persian), after a + or a bracket, cut by up to three
// separators (space, dot, underscore, dash, slash, bracket) between two digits.

const DIGIT = '[0-9\\u0660-\\u0669\\u06F0-\\u06F9]';
const SEP = '[\\s._\\-/()]';
const RUN = `[+(]{0,2}${DIGIT}(?:${SEP}{0,3}${DIGIT}){7,}`;

/** A calendar day, year first or last, is digits and separators too, and never a phone. */
const YEAR_FIRST = `${DIGIT}{4}([./-])${DIGIT}{1,2}\\1${DIGIT}{1,2}`;
const YEAR_LAST = `${DIGIT}{1,2}([./-])${DIGIT}{1,2}\\2${DIGIT}{4}`;
const DAY = new RegExp(`^(?:${YEAR_FIRST}|${YEAR_LAST})$`, 'u');

const MASK = '•••';

const masked = (run: string): string => (DAY.test(run) ? run : MASK);

export const maskPhones = (text: string): string => text.replace(new RegExp(RUN, 'gu'), masked);

/** The phone-like runs of a text, a calendar day left out. */
export const phoneRuns = (text: string): string[] =>
  [...text.matchAll(new RegExp(RUN, 'gu'))].map((m) => m[0]).filter((run) => !DAY.test(run));

export const hasPhone = (text: string): boolean => phoneRuns(text).length > 0;
