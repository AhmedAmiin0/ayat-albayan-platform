import { INVISIBLE, withoutMarks } from './plain-text';
import { isDays, isSpared } from './spared-runs';

// Teachers never see a family's phone (docs/72 Part 7 item 6): a family may name a file after a
// number or type one, so what a teacher reads loses every run of 7 or more digits of any script,
// after a + or a bracket, cut by up to three separators, or by one sign among blanks.
// One pattern, read left to right: a clock and WhatsApp's own file names are taken first, so that
// a number beside them is judged alone.

export const PHONE_MASK = '•••';

const DIGIT = '\\p{Nd}';
const MARKS = `${INVISIBLE}*`;
const BLANK = '\\p{White_Space}';
/** The one dot that is no mask: a masked text must read the same when it is masked again. */
const BULLET = '(?<!•)•(?!•)';
const DASHES = '\\-\\u2010-\\u2015\\u2043\\u2212\\uFE63\\uFF0D\\u0640';
const SIGN = `(?:[${DASHES}._/\\\\()+|~=\\u2800'\\u2018\\u2019]|${BULLET})`;

/** A short number that opens a line or a bracket and counts what follows: «2- », «(30 minutes)». */
const COUNT = `[\\n(]${MARKS}${DIGIT}{1,3}(?: ?[${DASHES}.)] ?|[ \\u00A0]+)(?!\\u0640)\\p{L}`;
/** Separators and marks share no sign: one that is both makes a long text take minutes. */
const SEPARATOR = `(?!${COUNT})(?:${BLANK}|${SIGN})`;
const BLANKS = `(?:(?!${COUNT})${BLANK}${MARKS}){1,3}`;
const GAP = `${MARKS}(?:${BLANKS}${SIGN}${MARKS}${BLANKS}|(?:${SEPARATOR}${MARKS}){0,3})`;

const CLOCK = `(?<!${DIGIT})${DIGIT}{1,2}:${DIGIT}{2}(?!${DIGIT})`;
const WHATSAPP_FILE = `(?<!${DIGIT})${DIGIT}{8}-WA${DIGIT}{4}(?!${DIGIT})`;
const KEYCAP = '(?:\\uFE0F?\\u20E3)?';
const RUN = `[+(]{0,2}${DIGIT}(?:${GAP}(?!${CLOCK})${DIGIT}){6,}${KEYCAP}(?:${MARKS}\\))?`;

const RUNS = new RegExp(`${CLOCK}|${WHATSAPP_FILE}|${RUN}`, 'gu');

const count = (text: string, sign: string): number => text.split(sign).length - 1;

/** The bracket that closes a hidden one goes with it; one opened before the number stays. */
const hidden = (run: string): string =>
  run.endsWith(')') && count(run, ')') > count(run, '(') ? `${PHONE_MASK})` : PHONE_MASK;

/** A number may be cut by a new line, so only a day on its own line stays beside a masked one. */
const maskRun = (run: string): string => {
  const lines = run.split('\n');
  const apart = lines.some(isDays) && lines.every((line) => isDays(line) || hasPhone(line));
  return apart ? lines.map(maskPhones).join('\n') : hidden(run);
};

export function maskPhones(text: string): string {
  return text.replace(RUNS, (run) => (isSpared(run) ? run : maskRun(run)));
}

/** The phone-like runs of a text. */
export const phonesIn = (text: string): string[] =>
  [...text.matchAll(RUNS)].map(([run]) => run).filter((run) => !isSpared(run));

export const hasPhone = (text: string): boolean => maskPhones(text) !== text;

/** A text that is nothing but one number, such as a contact saved under its phone. */
export const isPhoneOnly = (text: string): boolean =>
  maskPhones(withoutMarks(text).trim()) === PHONE_MASK;
