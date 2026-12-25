import { isCalendarDay, isDayAndMonth, isFileDay, isTime } from './calendar-day';
import { digitCount, latinDigits, withoutMarks } from './plain-text';

// What looks like a number but is none: only these shapes are spared, and in doubt a run is
// masked. A price list is round prices only (each ends in 0, none starts with 0), so a phone
// passes as one only when it is cut into round groups.

/** From seven digits on a run can be a phone: the shortest local number has seven. */
const FEWEST_DIGITS = 7;
const ROUND_PRICES = /^[1-9]\d{0,2}0(?:[\s\-/]{1,3}[1-9]\d{0,2}0)+$/u;
const AMOUNT = /^[1-9]\d{0,5}\.\d{2}$/u;

const DASHES = /[\u2010-\u2015\u2043\u2212\uFE63\uFF0D\u0640]/gu;
/** The run as it is read: latin digits, one kind of dash, no marks and no bracket around it. */
const plain = (run: string): string =>
  latinDigits(withoutMarks(run))
    .replace(DASHES, '-')
    .replace(/^\(|\)$/gu, '')
    .trim();

const DAY = /(?<!\d)\d{1,4}(?<sep>[./-])\d{1,2}\k<sep>\d{1,4}(?!\d)/gu;
const PAIR = /(?<![\d./])(?<a>\d{1,3})\/(?<b>\d{1,3})(?![\d./])/gu;
const UNPADDED = /^[1-9]/u;

const pairSign = (pair: string, a: string, b: string): string => {
  if (isDayAndMonth(a, b)) return 'm';
  return [a, b].every((n) => UNPADDED.test(n)) ? 'p' : pair;
};
/** The run with a letter for what it is made of: d a full day, m a day and month, p any n/m. */
const outline = (text: string): string =>
  text
    .replace(DAY, (day) => (isCalendarDay(day) ? 'd' : day))
    .replace(PAIR, (pair, a: string, b: string) => pairSign(pair, a, b));

/** Its number in a list or the hour before it. */
const BEFORE = String.raw`(?:[1-9]\d?[-.)]?\s{1,2})?`;
const HOURS = String.raw`(?:[01]?\d|2[0-4])[\s.-]{1,3}[0-5]?\d`;
/**
 * Behind blanks an hour, two hours or a mark; behind one sign only a copy number, as more digits
 * are a number cut into twos: 2010-01-23-45-67.
 */
const BEHIND = String.raw`(?:[\s(][\s()-]{0,2}(?:${HOURS}|\d{1,3})|[-_]\d{1,2})?`;
const DAYS = /^(?:[dm]\s*-\s*)*d$/u;
const DAYS_BESIDE = new RegExp(`^${BEFORE}(?:[dm]\\s*-\\s*)*d${BEHIND}$`, 'u');
const PAIRS = /^[mp](?:[\s()-]{1,3}[mp])+$/u;

const DAY_AND_TIME = /^d[\s_-](?<time>\d{6})$/u;
const FILE_STAMP = /^(?<day>\d{8})(?:-WA\d{4}|[_-](?<time>\d{6})(?:\d{3})?(?:[_-]\d{1,2})?)$/u;
const COPY = /^(?<h>\d{2})\.(?<m>\d{2})\.(?<s>\d{2}) \(\d{1,2}$/u;

/** The name a phone gives a photo, a recording or a screenshot: its day, then its time. */
const isFileStamp = (text: string): boolean => {
  const { day = '', time = '000000' } = FILE_STAMP.exec(text)?.groups ?? {};
  return isFileDay(day) && isTime(time);
};
const isDayAndTime = (text: string): boolean => {
  const { time = '' } = DAY_AND_TIME.exec(outline(text))?.groups ?? {};
  return isTime(time);
};
/** «14.05.22 (1)», the second copy of a photo. */
const isTimedCopy = (text: string): boolean => {
  const { h = '', m = '', s = '' } = COPY.exec(text)?.groups ?? {};
  return isTime(`${h}${m}${s}`);
};

/** «1 2 3 4 5 6 7»: each number is the one before it and one more. */
const isCounted = (text: string): boolean => {
  const numbers = text.split(/[\s-]+/u);
  const next = (n: string, i: number) => i === 0 || n === String(Number(numbers[i - 1]) + 1);
  return numbers.length > 2 && numbers.every((n, i) => UNPADDED.test(n) && next(n, i));
};

/** One day or more and nothing else. */
export const isDays = (line: string): boolean => DAYS.test(outline(plain(line)));
const isDayInWords = (text: string): boolean =>
  text.split('\n').every((line) => DAYS_BESIDE.test(outline(line.trim())));

const HARMLESS: readonly ((text: string) => boolean)[] = [
  (text) => digitCount(text) < FEWEST_DIGITS,
  isDayInWords,
  (text) => PAIRS.test(outline(text)),
  isDayAndTime,
  isFileStamp,
  isTimedCopy,
  isCounted,
  (text) => ROUND_PRICES.test(text),
  (text) => AMOUNT.test(text),
];

export const isSpared = (run: string): boolean => {
  const text = plain(run);
  return HARMLESS.some((harmless) => harmless(text));
};
