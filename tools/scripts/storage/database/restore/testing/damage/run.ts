import type { Damage, DatabaseDamage, Finding, Outcome, Programs } from './damage.types.ts';
import { faultsOfCompare, faultsOfSentence, greenFaults } from './judge.ts';

type Say = (line: string) => void;
type Finders = {
  readonly [Name in Damage['program']]: (
    damage: Extract<Damage, { program: Name }>,
    programs: Programs,
  ) => Finding;
};

const refused = (outcome: Outcome, what: string): string[] =>
  outcome.status === 0 ? [] : [`could not be ${what} (psql ended with ${String(outcome.status)})`];

const inWords = (outcome: Outcome, says: string): Finding => ({
  faults: faultsOfSentence(outcome, says),
  log: outcome.log,
});

function inDatabase({ damage, undo, report }: DatabaseDamage, programs: Programs): Finding {
  const made = programs.sql(damage);
  if (made.status !== 0) return { faults: refused(made, 'made'), log: made.log };
  const compared = programs.compare();
  const undone = programs.sql(undo);
  return {
    faults: [...faultsOfCompare(compared, report), ...refused(undone, 'undone')],
    log: compared.log + undone.log,
  };
}

const FINDERS: Finders = {
  compare: inDatabase,
  needs: ({ lost, says }, programs) => inWords(programs.needs(lost), says),
  open: ({ parts, says }, programs) => inWords(programs.open(parts), says),
};

function find<Name extends Damage['program']>(
  damage: Extract<Damage, { program: Name }>,
  programs: Programs,
): Finding {
  const finder: Finders[Name] = FINDERS[damage.program];
  return finder(damage, programs);
}

/** Does the work and tells it in one line, with what was wrong and the program's words below. */
function tell(say: Say, title: string, work: () => Finding): boolean {
  const start = performance.now();
  const { faults, log } = work();
  const good = faults.length === 0;
  const seconds = ((performance.now() - start) / 1000).toFixed(1);
  say(`${good ? 'ok   ' : 'WRONG'}  ${title}  (${seconds} s)`);
  if (good) return true;
  for (const fault of faults) say(`         ${fault}`);
  for (const line of log.split('\n').filter(Boolean)) say(`       | ${line}`);
  return false;
}

/**
 * Every damage alone. One comparison follows the last undo: nothing in between repairs anything,
 * so it is green only when every single undo was whole, and the check takes half the time.
 */
export function runDamages(damages: readonly Damage[], programs: Programs, say: Say): boolean {
  if (damages.length === 0) throw new Error('no damages were given');
  const seen = damages.map((damage) =>
    tell(say, `${damage.program.padEnd(8)} is red: ${damage.name}`, () => find(damage, programs)),
  );
  const green = tell(say, 'compare  is green: everything is undone', () => {
    const compared = programs.compare();
    return { faults: greenFaults(compared), log: compared.log };
  });
  return green && seen.every(Boolean);
}
