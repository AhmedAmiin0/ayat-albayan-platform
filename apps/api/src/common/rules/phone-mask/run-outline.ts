import { isCalendarDay, isDayAndMonth, isShortDay } from './calendar-day';

// A run is judged by what its pieces can be read as. A piece is a number, or up to three numbers
// joined by one sign, and it may be read in more than one way: 10.11 is an hour and a day.

const PIECE = new RegExp(
  [
    String.raw`(?<!\d)\d{1,4}(?<sep>[./_-])\d{1,2}\k<sep>\d{1,4}(?!\d)`,
    String.raw`(?<![\d./])\d{1,3}(?:\.\d{1,2})?(?:/\d{1,3}(?![\d./])|\s?%(?!\p{Nd}))`,
    String.raw`(?<![\d-])\d{1,3}-\d{1,3}(?![\d-])`,
    String.raw`(?<![\d./-]|-\s)\d{1,3}\s-\s\d{1,3}(?![\d./-]|\s-)`,
    String.raw`(?<![\d./])\d{1,2}\.\d{1,2}(?![\d./])`,
    String.raw`\p{Nd}+`,
  ].join('|'),
  'gu',
);

const PAIR = /^(?<a>\d{1,2})[./-](?<b>\d{1,2})$/u;
const MARK = /^(?<got>(?:0|[1-9]\d{0,2})(?:\.\d{1,2})?)(?:\/(?<of>1?5|25|[1-6]0|100)|%)$/u;
const RANGE = /^(?<from>[1-9]\d{0,2})[-/](?<to>[1-9]\d{0,2})$/u;

const VERSE = /^(?<surah>[1-9]\d{0,2})\/(?<verse>[1-9]\d{0,2})$/u;
const QURAN = { surahs: 114, verses: 286 };

/** Two ranges side by side are told from a cut number when each is as short as this. */
const SHORT_RANGE = 10;
/** The pages of the printed Quran, and how many of them or of a surah's verses one line names. */
const PAGES = { from: 100, to: 604, most: 50 };

interface Range {
  from: number;
  to: number;
}
const asRange = (piece: string): Range => {
  const { from, to } = RANGE.exec(piece)?.groups ?? {};
  return { from: Number(from), to: Number(to) };
};
const isRange = ({ from, to }: Range): boolean => from < to;

const isDayOfMonth = (piece: string): boolean => {
  const { a, b } = PAIR.exec(piece)?.groups ?? {};
  return isDayAndMonth(a, b);
};
const isMark = (piece: string): boolean => {
  const { got, of = '100' } = MARK.exec(piece)?.groups ?? {};
  return Number(got) <= Number(of);
};
const isVerse = (piece: string): boolean => {
  const { surah, verse } = VERSE.exec(piece)?.groups ?? {};
  return Number(surah) <= QURAN.surahs && Number(verse) <= QURAN.verses;
};
const isShortRange = (piece: string): boolean => {
  const range = asRange(piece);
  return isRange(range) && range.to - range.from <= SHORT_RANGE;
};
const isPages = (piece: string): boolean => {
  const { from, to } = asRange(piece);
  const known = from >= PAGES.from && to <= PAGES.to && piece.includes('-');
  return known && from < to && to - from <= PAGES.most;
};

/** The letter of each reading. */
const READINGS: Readonly<Record<string, (piece: string) => boolean>> = {
  /** A full day that ends with its year, and one that starts with it. */
  d: (piece) => /\d{4}$/u.test(piece) && isCalendarDay(piece),
  y: (piece) => /^\d{4}/u.test(piece) && isCalendarDay(piece),
  /** A day with a year of two digits, and one without a year. */
  s: isShortDay,
  m: isDayOfMonth,
  /** An hour with its minutes behind a dot. */
  c: (piece) => /^(?:[01]?\d|2[0-4])\.[0-5]\d$/u.test(piece),
  k: isMark,
  /** A verse behind its surah, and behind one of the first nine, 2/255: too odd for a number. */
  v: isVerse,
  u: (piece) => /^\d\//u.test(piece) && isVerse(piece),
  /** A range of any length, a short one, and one of pages. */
  w: (piece) => isRange(asRange(piece)),
  /** An hour with its minutes behind a dash, which only a full day makes sure. */
  t: (piece) => /^(?:[01]?\d|2[0-4])-[0-5]\d$/u.test(piece),
  r: isShortRange,
  g: isPages,
  /** Bare numbers: an hour, minutes, one digit, an hour or a day in front of a day, a count. */
  h: (piece) => /^(?:[01]?\d|2[0-4])$/u.test(piece),
  i: (piece) => /^[0-5]?\d$/u.test(piece),
  o: (piece) => /^[1-9]$/u.test(piece),
  l: (piece) => /^[1-9]\d?$/u.test(piece),
  n: (piece) => /^\d{1,3}$/u.test(piece),
};
/** Upper case, so that no pattern takes it for a piece or for a sign. */
const UNKNOWN = 'X';

const writtenOf = (piece: string): string => piece.replace(/\s/gu, '');
const readingsOf = (piece: string): string => {
  const written = writtenOf(piece);
  const letters = Object.entries(READINGS).filter(([, fits]) => fits(written));
  return letters.map(([letter]) => letter).join('') || UNKNOWN;
};

/** The run with the letters of its readings in place of every piece; the signs between stay. */
export const outlineOf = (text: string): string => text.replace(PIECE, readingsOf);

const FULL_DAY = /[dy]/u;
/** What a run holds beside its full days. */
export const withoutDays = (text: string): string =>
  text.replace(PIECE, (piece) => (FULL_DAY.test(readingsOf(piece)) ? '' : piece));

/** The ranges of a run, in order. */
export const rangesOf = (text: string): Range[] =>
  [...text.matchAll(PIECE)].map(([piece]) => asRange(writtenOf(piece))).filter(isRange);

const isTaught = (piece: string): boolean => {
  const range = asRange(piece);
  return isRange(range) && range.to <= PAGES.to && piece.includes('-');
};
/** What a line of homework is made of. A piece is the first of these it can be. */
const HOMEWORK: readonly (readonly [string, (piece: string) => boolean])[] = [
  /** A mark or a percent, then a day with a slash and without a full year. */
  ['k', (piece) => /[/%]/u.test(piece) && isMark(piece)],
  ['m', (piece) => piece.includes('/') && (isDayOfMonth(piece) || isShortDay(piece))],
  /** A range of verses or pages, apart from one of two digits each: 34-56 may be half a number. */
  ['q', (piece) => /^\d\d-\d\d$/u.test(piece) && isTaught(piece)],
  ['r', isTaught],
  /** Bare numbers: of one digit, of two, and a page of three. */
  ['o', (piece) => /^[1-9]$/u.test(piece)],
  ['l', (piece) => /^[1-9]\d$/u.test(piece)],
  ['b', (piece) => /^[1-6]\d\d$/u.test(piece) && Number(piece) <= PAGES.to],
];
const homeworkOf = (piece: string): string =>
  HOMEWORK.find(([, fits]) => fits(writtenOf(piece)))?.[0] ?? UNKNOWN;
/** The run with one letter in place of every piece, as a teacher sets and marks homework. */
export const homeworkOutline = (text: string): string => text.replace(PIECE, homeworkOf);
