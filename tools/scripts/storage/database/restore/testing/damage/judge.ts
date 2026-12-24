// Says why a damage does not count as found. A program must be red for the right reason: one that
// broke down, or that found something else as well, has proven nothing.
import type { Compared, Counts, Outcome } from './damage.types.ts';
import { reportSchema } from './report.schemas.ts';

const RED = 1;
// Shapes that only a value of an invented row has: a sign-in, a phone, an id, a message's id.
const ROW_VALUE = /@e2e\.local|\+9665\d{8}|[\da-f]{8}(?:-[\da-f]{4}){3}-[\da-f]{12}|wamid\./i;

const when = (wrong: boolean, fault: string): string[] => (wrong ? [fault] : []);

const statusFaults = ({ status }: Outcome, wanted: number): string[] =>
  when(status !== wanted, `ended with ${String(status)}, not ${wanted}`);

/** `links 2, rows 1`; the zeros are left out. */
export function wordsOf(counts: Counts): string {
  const some = Object.entries(counts).filter(([, count]) => count !== 0);
  return (
    some
      .map(([kind, count]) => `${kind} ${count}`)
      .toSorted()
      .join(', ') || 'nothing'
  );
}

function countFaults(report: string, wanted: Counts): string[] {
  const read = reportSchema.safeParse(report);
  if (!read.success) return ['the file REPORT cannot be read'];
  const found = wordsOf(read.data);
  return when(found !== wordsOf(wanted), `found ${found}, not ${wordsOf(wanted)}`);
}

const comparedFaults = (compared: Compared, wanted: number, counts: Counts): string[] => [
  ...statusFaults(compared, wanted),
  ...countFaults(compared.report, counts),
  ...when(ROW_VALUE.test(compared.log), 'the log shows a value of a row'),
];

export const faultsOfCompare = (compared: Compared, wanted: Counts): string[] =>
  comparedFaults(compared, RED, wanted);

export const greenFaults = (compared: Compared): string[] => comparedFaults(compared, 0, {});

/** For the programs that answer in words: red, and the words are there. */
export const faultsOfSentence = (outcome: Outcome, words: string): string[] => [
  ...statusFaults(outcome, RED),
  ...when(!outcome.log.includes(words), `does not say «${words}»`),
];
