// Invented texts for the property test: numbers cut in every way the rule must catch, and the
// days, prices and verses it must leave alone. The same seed gives the same texts.

type Rand = () => number;

/** Park and Miller's generator: whole numbers under 2^53, so every machine draws the same. */
export function seeded(seed: number): Rand {
  let state = seed;
  return () => {
    state = (state * 48_271) % 2_147_483_647;
    return state / 2_147_483_647;
  };
}

const between = (rand: Rand, low: number, high: number): number =>
  low + Math.floor(rand() * (high - low + 1));
const pick = (rand: Rand, from: readonly string[]): string =>
  from[Math.floor(rand() * from.length)] ?? '';
const many = (count: number, make: () => string): string =>
  Array.from({ length: count }, make).join('');

/** The zeros of the Latin, Arabic-Indic, Persian and Devanagari digits. */
const ZEROS = [0x30, 0x660, 0x6f0, 0x966];
const inScript = (text: string, zero: number): string =>
  text.replace(/\d/gu, (d) => String.fromCodePoint(zero + Number(d)));

const SEPARATORS = [
  ...[' ', '\u00A0', '\t', '\n', '.', '_', '-', '/', '(', ')', '+'],
  ...['\u2010', '\u2011', '\u2012', '\u2013', '\u2014', '\u2015', '\u2212'],
  ...['|', '~', '=', "'", '\u2019', '\\', '\u2043', '\uFE63', '\uFF0D', '\u0640', '\u2800'],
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

/**
 * 9 to 14 digits behind a prefix, inside words. The last digit is never 0: a number whose groups
 * all end in 0 reads as a price list, a known gap with a test of its own.
 */
export function randomNumber(rand: Rand): { before: string; number: string; after: string } {
  const digits = many(between(rand, 8, 13), () => String(between(rand, 0, 9)));
  const zero = ZEROS[between(rand, 0, 3)] ?? 0x30;
  const whole = `${pick(rand, PREFIXES)}${digits}${between(rand, 1, 9)}`;
  const cut = whole.replace(/\d/gu, (d) => d + gap(rand));
  const number = inScript(cut, zero).replace(/\P{Nd}+$/u, '');
  return { before: pick(rand, WORDS), number, after: pick(rand, WORDS) };
}

const dayAndMonth = (rand: Rand, sep: string): string =>
  pick(rand, [
    `${between(rand, 1, 31)}${sep}${between(rand, 1, 12)}`,
    `${between(rand, 1, 12)}${sep}${between(rand, 1, 31)}`,
  ]);
const year = (rand: Rand): number =>
  rand() < 0.3 ? between(rand, 1400, 1500) : between(rand, 1900, 2100);
const day = (rand: Rand): string => {
  const sep = pick(rand, ['-', '/', '.', '\u200F/']);
  return rand() < 0.5
    ? `${year(rand)}${sep}${dayAndMonth(rand, sep)}`
    : `${dayAndMonth(rand, sep)}${sep}${year(rand)}`;
};
const time = (rand: Rand): string =>
  `${between(rand, 0, 23)}:${String(between(rand, 0, 59)).padStart(2, '0')}`;
const price = (rand: Rand): string => String(between(rand, 1, 999) * 10);
const verse = (rand: Rand): number => between(rand, 1, 286);

const outOf100 = (rand: Rand): string => `${between(rand, 1, 100)}/100`;
const lined = (rand: Rand, count: number): string =>
  Array.from({ length: count }, (_, i) => `${i + 1}- ${day(rand)}`).join('\n');

const HARMLESS: readonly ((rand: Rand) => string)[] = [
  day,
  (rand) => `${day(rand)}${pick(rand, [' ', '\n', ' (', ' - '])}${between(rand, 1, 12)} م`,
  (rand) => `${day(rand)}\n${between(rand, 1, 114)}- سورة`,
  (rand) => lined(rand, between(rand, 1, 4)),
  (rand) => `${outOf100(rand)} - ${outOf100(rand)}`,
  (rand) => `${day(rand)} ${time(rand)}`,
  (rand) => `${time(rand)} ${day(rand)}`,
  (rand) => `${day(rand)}${pick(rand, ['-', ' - ', ' – '])}${day(rand)}`,
  (rand) => [price(rand), price(rand), price(rand)].join(pick(rand, [' ', '-', '/', ' - '])),
  (rand) => `${between(rand, 1, 999_999)}.${between(rand, 10, 99)}`,
  (rand) => `${between(rand, 1, 114)}:${verse(rand)}-${verse(rand)}`,
  (rand) => `${verse(rand)}-${verse(rand)}`,
];

const SCRIPTS = [0x30, 0x660, 0x6f0];

/** A day, a day with a time, two days, prices, an amount or verses, in the digits people use. */
export function randomHarmless(rand: Rand): string {
  const make = HARMLESS[Math.floor(rand() * HARMLESS.length)] ?? day;
  return inScript(make(rand), SCRIPTS[between(rand, 0, 2)] ?? 0x30);
}
