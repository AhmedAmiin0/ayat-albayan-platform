import { isNamedDay } from './file-stamp';
import { INVISIBLE, withoutMarks } from './plain-text';
import { cutNumber, isListWithCount } from './run-count';
import { isSpared, standsAlone } from './spared-runs';

// A teacher never sees a family's phone (docs/72 Part 7 item 6): a family may name a file after a
// number or type one, so what a teacher reads loses every run of 7 or more digits of any script,
// after a + or a bracket, cut by up to six signs, with blanks around them or without.
// One pattern, read left to right, takes the widest run first; then the run is judged as a whole
// (spared-runs.ts) and cut only where a part is harmless by itself. A clock and WhatsApp's own file
// names are taken before it, so that a number beside them is judged alone.

export const PHONE_MASK = '•••';

const DIGIT = '\\p{Nd}';
const MARKS = `${INVISIBLE}*`;
const BLANK = '\\p{White_Space}';
/** The one dot that is no mask: a masked text must read the same when it is masked again. */
const BULLET = '(?<!•)•(?!•)';
/** Commas cut sums, stars make bold text, colons clocks and verses, middle dots lists. */
const LEFT_OUT = ',\\u060C\\u066C*:\\u00B7';
/** Blanks, signs and marks share nothing: a sign that is two of them makes a long text endless. */
const SIGN = `(?:(?!${INVISIBLE}|${BLANK})[^\\p{L}${DIGIT}•${LEFT_OUT}]|\\u0640|${BULLET})`;
/** Four blanks in a row part two columns. */
const BLANKS = `(?:${BLANK}${MARKS}){0,3}`;
const GAP = `${MARKS}${BLANKS}(?:${SIGN}${MARKS}${BLANKS}){0,6}`;

const CLOCK = `(?<!${DIGIT})${DIGIT}{1,2}:${DIGIT}{2}(?!${DIGIT})`;
const WHATSAPP_FILE = `(?<!${DIGIT})${DIGIT}{8}-WA${DIGIT}{4}(?!${DIGIT})`;
/** Its eight letters and digits hold a letter, or they may be a number of eight digits. */
const SAVED_FILE = `(?<!\\d)(?:\\d{2}\\.){2}\\d{2}_(?=\\d*[a-f])[\\da-f]{8}(?![\\da-z])`;
const KEYCAP = '(?:\\uFE0F?\\u20E3)?';
const RUN = `[+(]{0,2}${DIGIT}(?:${GAP}(?!${CLOCK})${DIGIT}){6,}${KEYCAP}(?:${MARKS}[)%\\u066A])?`;

const RUNS = new RegExp(`${CLOCK}|${WHATSAPP_FILE}|${SAVED_FILE}|${RUN}`, 'gu');

/** The bracket that closes a hidden one goes with it; one opened before the number stays. */
const hidden = (run: string): string => {
  const closesOther = run.split(')').length > run.split('(').length;
  return run.endsWith(')') && closesOther ? `${PHONE_MASK})` : PHONE_MASK;
};

/** A number may be cut by a new line, so only a line that stands alone stays beside a number. */
const maskLines = (run: string): string => {
  const lines = run.split('\n');
  const apart =
    lines.some(standsAlone) && lines.every((line) => standsAlone(line) || hasPhone(line));
  return apart ? lines.map(maskPhones).join('\n') : hidden(run);
};

/** So far a counted word or the ending of a file is looked for. */
const NEAR = 12;

const isHarmless = (before: string, run: string, behind: string): boolean =>
  isSpared(run) || isNamedDay(before, run, behind) || isListWithCount(run, behind);

const maskRun = (run: string, at: number, text: string): string => {
  const end = at + run.length;
  const [before, behind] = [text.slice(Math.max(0, at - 2), at), text.slice(end, end + NEAR)];
  if (isHarmless(before, run, behind)) return run;
  const cut = cutNumber(run, behind);
  return cut === undefined ? maskLines(run) : maskPhones(cut.body) + cut.count;
};

export function maskPhones(text: string): string {
  return text.replace(RUNS, maskRun);
}

/** The phone-like runs of a text. */
export const phonesIn = (text: string): string[] =>
  [...text.matchAll(RUNS)].map(([run]) => run).filter((run) => !isSpared(run));

export const hasPhone = (text: string): boolean => maskPhones(text) !== text;

/** A text that is nothing but one number, such as a contact saved under its phone. */
export const isPhoneOnly = (text: string): boolean =>
  maskPhones(withoutMarks(text).trim()) === PHONE_MASK;
