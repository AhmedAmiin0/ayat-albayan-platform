import { between, inScript, pick, ZEROS } from './seeded.fakes';
import type { Rand } from './seeded.types';

// Invented texts the rule must leave alone: days, hours, prices, marks, verses and lists of them.

type Make = (rand: Rand) => string;

const dayAndMonth = (rand: Rand, sep: string): string =>
  pick(rand, [
    `${between(rand, 1, 31)}${sep}${between(rand, 1, 12)}`,
    `${between(rand, 1, 12)}${sep}${between(rand, 1, 31)}`,
  ]);
const year: Make = (rand) =>
  String(rand() < 0.3 ? between(rand, 1400, 1500) : between(rand, 1900, 2100));
const yearLast: Make = (rand) => {
  const sep = pick(rand, ['-', '/', '.', '\u200F/']);
  return `${dayAndMonth(rand, sep)}${sep}${year(rand)}`;
};
const yearFirst: Make = (rand) => {
  const sep = pick(rand, ['-', '/', '.', '\u200F/']);
  return `${year(rand)}${sep}${dayAndMonth(rand, sep)}`;
};
const day: Make = (rand) => (rand() < 0.5 ? yearFirst : yearLast)(rand);
const minutes: Make = (rand) => String(between(rand, 0, 59)).padStart(2, '0');
const time: Make = (rand) => `${between(rand, 0, 23)}:${minutes(rand)}`;
const price: Make = (rand) => String(between(rand, 1, 999) * 10);
const verse: Make = (rand) => String(between(rand, 1, 286));

const outOf100: Make = (rand) => `${between(rand, 1, 100)}/100`;
const lined = (rand: Rand, count: number): string =>
  Array.from({ length: count }, (_, i) => `${i + 1}- ${day(rand)}`).join('\n');

const ONE: readonly Make[] = [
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

/** A day, a day with a time, two days, prices, an amount or verses, in the digits people use. */
export function randomHarmless(rand: Rand): string {
  const make = ONE[Math.floor(rand() * ONE.length)] ?? day;
  return inScript(make(rand), ZEROS[between(rand, 0, 2)] ?? 0x30);
}

const hour: Make = (rand) => `${between(rand, 0, 24)}.${minutes(rand)}`;
const mark: Make = (rand) => {
  const outOf = Number(pick(rand, ['5', '10', '20', '100']));
  return `${between(rand, 0, outOf * 4) / 4}/${outOf}`;
};
/** At most ten long, wherever it begins. */
const shortRange: Make = (rand) => {
  const from = between(rand, 1, 900);
  return `${from}${pick(rand, ['-', '/'])}${from + between(rand, 1, 10)}`;
};
const dashDay: Make = (rand) => dayAndMonth(rand, pick(rand, ['-', '.', '/']));

const joined = (rand: Rand, make: Make, signs: readonly string[]): string =>
  Array.from({ length: between(rand, 2, 6) }, () => make(rand)).join(pick(rand, signs));
/** Any range, and each next one goes on where the last one ends, up or down. */
const touching: Make = (rand) => {
  const ends = [between(rand, 1, 90)];
  while (ends.length < 5) ends.push((ends.at(-1) ?? 0) + between(rand, 2, 200));
  const list = ends.slice(1).map((end, i) => `${(ends[i] ?? 0) + 1}-${end}`);
  return (rand() < 0.5 ? list : list.reverse()).join(pick(rand, [' ', '\n', ' / ']));
};
const counted: Make = (rand) => {
  const first = between(rand, 10, 110);
  const step = pick(rand, ['1', '-1']);
  const numbers = Array.from({ length: 4 }, (_, i) => first + 4 + i * Number(step));
  return numbers.join(pick(rand, [' ', '-', ' - ', ' / ', '\n']));
};

/** As days are typed from right to left, or with blanks around their signs. */
const typedDay: Make = (rand) =>
  `${between(rand, 1, 28)}/${between(rand, 1, 12)}/${year(rand)}`.replaceAll(
    '/',
    pick(rand, ['\\', ' / ', '/ ', ' /', ' - ']),
  );
/** Pages or verses with a mark, a day or the number of their line beside them. */
const pages: Make = (rand) => {
  const from = between(rand, 100, 560);
  return `${from}-${from + between(rand, 1, 44)}`;
};
const slashDay: Make = (rand) => dayAndMonth(rand, '/');
const HOMEWORK: readonly Make[] = [
  (rand) => `${pages(rand)} ${mark(rand)}`,
  (rand) => `${between(rand, 50, 100)}% ${pages(rand)}`,
  (rand) => `${slashDay(rand)} ${pages(rand)}`,
  (rand) => `${slashDay(rand)} ${mark(rand)}`,
  (rand) => `${pages(rand)} ×${between(rand, 2, 20)}`,
  (rand) => `${between(rand, 1, 9)}- ${pages(rand)}`,
];
const homework: Make = (rand) => {
  const line = HOMEWORK[Math.floor(rand() * HOMEWORK.length)] ?? pages;
  return Array.from({ length: between(rand, 1, 4) }, () => line(rand)).join('\n');
};

const SIGNS = [' ', '\n', ' - ', ' / ', ' → ', ') ('];
const LISTS: readonly Make[] = [
  (rand) => joined(rand, yearLast, SIGNS),
  (rand) => joined(rand, dashDay, SIGNS),
  (rand) => joined(rand, hour, [...SIGNS, '-']),
  (rand) => joined(rand, mark, SIGNS),
  (rand) => joined(rand, shortRange, SIGNS),
  (rand) => `${yearLast(rand)} ${joined(rand, hour, SIGNS)}`,
  touching,
  counted,
  typedDay,
  homework,
];

/** Days, hours, marks, ranges or counted numbers in a row, in the digits people use. */
export function randomList(rand: Rand): string {
  const make = LISTS[Math.floor(rand() * LISTS.length)] ?? counted;
  return inScript(make(rand), ZEROS[between(rand, 0, 2)] ?? 0x30);
}
