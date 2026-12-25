import { between, inScript, many, pick, ZEROS } from './seeded.fakes';
import type { Rand } from './seeded.types';

// Invented numbers, cut in every way the rule must catch. The same seed gives the same texts.

const SEPARATORS = [
  ...[' ', '\u00A0', '\t', '\n', '.', '_', '-', '/', '(', ')', '+'],
  ...['\u2010', '\u2011', '\u2012', '\u2013', '\u2014', '\u2015', '\u2212'],
  ...['|', '~', '=', "'", '\u2019', '\\', '\u2043', '\uFE63', '\uFF0D', '\u0640', '\u2800'],
  ...[';', '#', '"', '\u2026', '&', '!', '?', '\u061F', '\u2192', '[', ']', '\uFF0F', '\u2764'],
];
const INVISIBLE = [
  ...['', '', '\u00AD', '\u061C', '\u200B', '\u200E', '\u200F', '\u202A', '\u202C', '\u202E'],
  ...['\u2060', '\u2066', '\u2069', '\uFEFF', '\u200F\u200F\u200F\u200F'],
  ...['\u034F', '\u180E', '\uFE0F'],
];

const mark = (rand: Rand): string => pick(rand, INVISIBLE);
const separators = (rand: Rand): string =>
  many(between(rand, 0, 3), () => pick(rand, SEPARATORS) + mark(rand));
const spacedSign = (rand: Rand): string =>
  [' ', pick(rand, ['-', '.', '\u2013', '|']), ' ']
    .map((sign) => many(sign === ' ' ? between(rand, 1, 3) : 1, () => sign + mark(rand)))
    .join('');
/** Between two digits: often nothing, else up to three separators, or a sign among blanks. */
const gap = (rand: Rand): string =>
  rand() < 0.6 ? '' : mark(rand) + (rand() < 0.1 ? spacedSign : separators)(rand);

const PREFIXES = ['', '+', '00', '0', '(0', '(+', '20', '+20', '966', '+966', '1'];
const WORDS = ['', 'رقمي', 'رقمي: ', 'call', 'اتصل على ', 'phone=', '\u200F', '• ', '*', 'ـ'];

interface Typed {
  before: string;
  number: string;
  after: string;
}

/**
 * 9 to 14 digits behind a prefix, inside words. The last digit is never 0: a number whose groups
 * all end in 0 reads as a price list, a known gap with a test of its own.
 */
export function randomNumber(rand: Rand): Typed {
  const digits = many(between(rand, 8, 13), () => String(between(rand, 0, 9)));
  const zero = ZEROS[between(rand, 0, 3)] ?? 0x30;
  const whole = `${pick(rand, PREFIXES)}${digits}${between(rand, 1, 9)}`;
  const cut = whole.replace(/\d/gu, (d) => d + gap(rand));
  const number = inScript(cut, zero).replace(/\P{Nd}+$/u, '');
  return { before: pick(rand, WORDS), number, after: pick(rand, WORDS) };
}

const CUTS = [' ', '-', '.', '/', '\n', '(', ')', ' - ', ' (', ') ', '- ', '\n\n'];
const BEFORE = ['', 'رقمي ', 'call ', '(أم سارة) ', 'هاتف: '];
const BEHIND = [
  ...[' أم سارة', ' - أم سارة', '- أم سارة', '. call', ' me)', ''],
  ...[' آية', ' آيات', ' طالب جديد', ' درس السبت', ' مساء', ' يوم السبت'],
];
/** «0501234567» into «050 12-34(567»: one cut behind every two to four digits. */
const inGroups = (rand: Rand, digits: string): string => {
  const size = between(rand, 2, 4);
  if (digits.length < size + 2) return digits;
  return digits.slice(0, size) + pick(rand, CUTS) + inGroups(rand, digits.slice(size));
};

/** A cut that writes a real day with its year is a known limit too, so it is drawn again. */
const A_DAY =
  /(?<!\d)(?:(?:14|15|19|20|21)\d\d([./-])\d\d\1\d\d|\d\d([./-])\d\d\2(?:14|15|19|20|21)\d\d)(?!\d)/u;
const cutNumber = (rand: Rand): string => {
  const digits = many(between(rand, 6, 14), () => String(between(rand, 0, 9)));
  const number = inGroups(rand, `${digits}${between(rand, 1, 9)}`);
  return A_DAY.test(number) ? cutNumber(rand) : number;
};

/** 7 to 15 digits as people cut them, a word before and behind; its last digit is never 0. */
export function randomCut(rand: Rand): Typed {
  const number = cutNumber(rand);
  const zero = ZEROS[between(rand, 0, 2)] ?? 0x30;
  return { before: pick(rand, BEFORE), number: inScript(number, zero), after: pick(rand, BEHIND) };
}

const ONE_SIGN = ' -./\n()';
/** Every way to cut the digits into twos, threes and fours with these signs. */
export const cutsOf = (digits: string, signs = ONE_SIGN): string[] =>
  [2, 3, 4].flatMap((size) => {
    const rest = digits.slice(size);
    if (digits.length <= size) return digits.length === size ? [digits] : [];
    return cutsOf(rest, signs).flatMap((cut) =>
      Array.from(signs, (sign) => digits.slice(0, size) + sign + cut),
    );
  });
