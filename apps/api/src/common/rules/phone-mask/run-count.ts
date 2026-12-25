import { INVISIBLE, latinDigits, withoutMarks } from './plain-text';
import { isListOrPages, isListOrRange, isLongList } from './spared-runs';

// The last digits of a run can count the word behind it and be no part of a number: «582-604», new
// line, «10 verses». A number can be cut there as well, with any word behind it, so the word
// decides how sure the count is, and what stands before it has to make up for the rest.

/** Not \s, which holds U+FEFF, a mark as well: a row of them would be read again from each one. */
const COUNT = new RegExp(
  String.raw`[\p{White_Space}!?;(\u061F\u061B\u2026]\p{White_Space}?${INVISIBLE}*\p{Nd}{1,3}$`,
  'u',
);

interface Cut {
  body: string;
  count: string;
}
/** The run cut before the count it may end in. */
const splitCount = (run: string): Cut => {
  const at = COUNT.exec(run)?.index ?? run.length;
  return { body: run.slice(0, at), count: run.slice(at) };
};

const word = (words: readonly string[]): RegExp =>
  new RegExp(String.raw`^\s{0,3}(?:${words.join('|')})(?!\p{L})`, 'iu');

/** What a text or a lesson is measured in: no name, and nothing said about a number. */
const UNIT = word([
  'صفحة|صفحه|صفحات|وجه|أوجه|اوجه|سطر|أسطر|اسطر|كلمة|كلمات|سورة|سور|جزء|أجزاء|اجزاء',
  'حزب|أحزاب|احزاب|ربع|أرباع|ارباع|درجة|درجات|دقيقة|دقيقه|دقائق|pages|verses|minutes|min',
]);
/**
 * Counted too, but a verse is also a girl's name, and «private lessons» may follow a number. Three
 * to ten of a thing take the plural in Arabic, which the end of a number hardly ever happens to do.
 */
const MAYBE_UNIT = word(['آية|اية|آيات|ايات|حلقة|حلقات|حصة|حصص|مرات|أيام|ايام|ساعات']);
const PLURAL = word(['آيات|ايات|حلقات|حصص|مرات|أيام|ايام|ساعات']);
const THREE_TO_TEN = /\D(?:[3-9]|10)$/u;

const HOUR = /\D(?:[1-9]|1[0-2])$/u;
const OF_THE_DAY = word(['م|ص|مساء|صباحا|صباحًا|ظهرا|ظهرًا|عصرا|عصرًا|am|pm']);

/** The number of a line in a list, «2- revision», which stands behind a new line or a bracket. */
const LINE = /[^\p{Nd}\p{Zs}]\s?\p{Nd}$/u;
const ANY_WORD = /^[\s\-.)\u0640\u2010-\u2015\u2212]{0,3}\p{L}/u;

interface Kind {
  fits: (count: string, behind: string) => boolean;
  /** What it can stand under: the surer the count, the less it takes. */
  isUnder: (body: string) => boolean;
  /** Whether it is surely no part of a number that is complete without it. */
  endsNumber: boolean;
}
const KINDS: readonly Kind[] = [
  { fits: (_count, behind) => UNIT.test(behind), isUnder: isListOrRange, endsNumber: true },
  {
    fits: (count, behind) => THREE_TO_TEN.test(count) && PLURAL.test(behind),
    isUnder: isListOrRange,
    endsNumber: true,
  },
  {
    fits: (count, behind) => HOUR.test(count) && OF_THE_DAY.test(behind),
    isUnder: isListOrPages,
    endsNumber: true,
  },
  {
    fits: (count, behind) => LINE.test(count) && ANY_WORD.test(behind),
    isUnder: isListOrPages,
    endsNumber: false,
  },
  { fits: (_count, behind) => MAYBE_UNIT.test(behind), isUnder: isLongList, endsNumber: false },
];
const kindOf = (count: string, behind: string): Kind | undefined =>
  KINDS.find(({ fits }) => fits(latinDigits(withoutMarks(count)), behind));

/** «582-604», new line, «10» before «verses»: harmless with its count. */
export const isListWithCount = (run: string, behind: string): boolean => {
  const { body, count } = splitCount(run);
  return kindOf(count, behind)?.isUnder(body) ?? false;
};

/** The mobile numbers of Egypt and of the Gulf as written at home: no digit can follow them. */
const COMPLETE = /^0(?:1[0125]\d|5\d)\d{7}$/u;
/** «0501234567 (10» before «minutes»: the number and the count that is no part of it. */
export const cutNumber = (run: string, behind: string): Cut | undefined => {
  const cut = splitCount(run);
  const isComplete = COMPLETE.test(latinDigits(cut.body).replace(/\D/gu, ''));
  return isComplete && kindOf(cut.count, behind)?.endsNumber ? cut : undefined;
};
