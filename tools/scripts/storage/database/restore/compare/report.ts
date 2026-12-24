import type { Comparison, Counted, Difference, LeftOut, Totals } from './compare.types.ts';
import { differenceKindSchema } from './difference.schemas.ts';
import { placeOf } from './names/index.ts';

const MOST = 40;

/** `rows 1, links 2`: how often each word stands in the list. */
const numbers = (words: readonly string[]): string =>
  [...new Set(words)]
    .map((word) => `${word} ${words.filter((one) => one === word).length}`)
    .join(', ');

const totalLines = ({ tables, rows, counters, ...of }: Totals): string[] => [
  `compared: ${tables} tables, ${rows} rows, ${counters} counters`,
  `links: ${of.links}, rights: ${of.rights}, rules and other objects: ${of.rules},` +
    ` things outside the copy: ${of.outside}`,
];

const countedLine = (counted: readonly Counted[]): string => {
  const words = counted.map(({ type, fault }) => `${type} ${fault}`).sort();
  return `in the schema auth only counted: ${numbers(words) || 'nothing'}`;
};

const leftOutLines = ({ rights, roles }: LeftOut): string[] =>
  rights === 0
    ? []
    : [
        `::warning::${rights} rights to read belong to ${roles} roles that somebody made by hand` +
          ' and that this database does not have: make them again (docs/backups.md)',
      ];

const verdict = (differences: readonly Difference[]): string =>
  differences.length === 0
    ? 'the restored database is the copy: 0 differences'
    : `::error::the restored database is not the copy: ${differences.length} differences` +
      ` (${numbers(differences.map(({ kind }) => kind))})`;

/** What the public log says: totals of the whole, then the first differences. */
export function linesOf(result: Comparison, isPublic: (name: string) => boolean): string[] {
  const { totals, differences, counted, allowed, leftOut } = result;
  const listed = differences
    .slice(0, MOST)
    .map(({ kind, subject, fault }) => `- ${kind}: ${placeOf(subject, isPublic)}: ${fault}`);
  const more = differences.length - listed.length;
  return [
    ...totalLines(totals),
    countedLine(counted),
    `allowed differences: ${allowed}`,
    ...leftOutLines(leftOut),
    verdict(differences),
    ...listed,
    ...(more > 0 ? [`and ${more} more`] : []),
  ];
}

/** `kind=number` for every kind, for the check that breaks one thing at a time. */
export const reportText = (differences: readonly Difference[]): string =>
  differenceKindSchema.options
    .map((kind) => `${kind}=${differences.filter((one) => one.kind === kind).length}\n`)
    .join('');
