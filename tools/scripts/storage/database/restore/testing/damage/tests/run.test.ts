// The order of the work and what the log says, with a pretended database: it remembers what is
// broken in it, and the comparison reports exactly that.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { Compared, Damage, Outcome, Programs } from '../damage.types.ts';
import { runDamages } from '../run.ts';

const fine: Outcome = { status: 0, log: '' };
const POLICY: Damage = {
  name: 'a policy is dropped',
  program: 'compare',
  damage: 'policies+',
  undo: 'policies-',
  report: { policies: 1 },
};
const RIGHT: Damage = {
  name: 'a right is given',
  program: 'compare',
  damage: 'rights+',
  undo: 'rights-',
  report: { rights: 1 },
};
const KEY: Damage = { name: 'a key is away', program: 'needs', lost: 'k1', says: 'k1' };
const COPY: Damage = { name: 'a thin copy', program: 'open', parts: ['--a'], says: 'no list' };

interface Trial {
  readonly passed: boolean;
  readonly calls: readonly string[];
  readonly said: readonly string[];
}

function trial(damages: readonly Damage[], changes: Partial<Programs> = {}): Trial {
  const calls: string[] = [];
  const said: string[] = [];
  const broken = new Set<string>();
  const change: Readonly<Record<string, (kind: string) => unknown>> = {
    '+': (kind) => broken.add(kind),
    '-': (kind) => broken.delete(kind),
  };
  const programs: Programs = {
    sql: (text) => {
      calls.push(text);
      change[text.slice(-1)]?.(text.slice(0, -1));
      return fine;
    },
    compare: (): Compared => {
      calls.push('compare');
      const report = ['links=0', ...[...broken].map((kind) => `${kind}=1`)].join('\n');
      return { status: broken.size > 0 ? 1 : 0, log: 'totals', report };
    },
    needs: (lost) => ({ status: 1, log: `${lost} is not saved` }),
    open: (parts) => ({ status: 1, log: `${parts.join(' ')}: no list` }),
    ...changes,
  };
  return { passed: runDamages(damages, programs, (line) => said.push(line)), calls, said };
}

test('each damage stands alone: made, compared, undone; at the end all is green again', () => {
  const { passed, calls, said } = trial([POLICY, RIGHT, KEY, COPY]);
  assert.equal(passed, true, said.join('\n'));
  const wanted = ['policies+', 'compare', 'policies-', 'rights+', 'compare', 'rights-', 'compare'];
  assert.deepEqual(calls, wanted);
});

test('the log has one line for each damage, with the program that saw it', () => {
  const { said } = trial([POLICY, KEY, COPY]);
  assert.deepEqual(
    said.map((line) => line.replace(/ +\(\d+\.\d s\)$/, '')),
    [
      'ok     compare  is red: a policy is dropped',
      'ok     needs    is red: a key is away',
      'ok     open     is red: a thin copy',
      'ok     compare  is green: everything is undone',
    ],
  );
});

test('a damage that nobody sees is named with what was expected, and the next ones still run', () => {
  const blind = (): Compared => ({ status: 0, log: 'all is well', report: 'links=0' });
  const { passed, calls, said } = trial([POLICY, KEY], { compare: blind });
  assert.equal(passed, false);
  assert.deepEqual(calls, ['policies+', 'policies-']);
  assert.match(said[0] ?? '', /^WRONG {2}compare {2}is red: a policy is dropped/);
  assert.deepEqual(said.slice(1, 4), [
    '         ended with 0, not 1',
    '         found nothing, not policies 1',
    '       | all is well',
  ]);
  assert.match(said[4] ?? '', /^ok {5}needs/);
});

test('a damage that could not be made proves nothing and is not undone', () => {
  const refuse = (): Outcome => ({ status: 3, log: 'ERROR: must be owner' });
  const { passed, calls, said } = trial([POLICY], { sql: refuse });
  assert.equal(passed, false);
  assert.deepEqual(calls, ['compare']);
  assert.deepEqual(said.slice(1, 3), [
    '         could not be made (psql ended with 3)',
    '       | ERROR: must be owner',
  ]);
});

test('a damage that stays is a fault: at once when the undo fails, else at the end', () => {
  const sql = (text: string): Outcome => (text.endsWith('-') ? { status: 3, log: 'no' } : fine);
  const red = (): Compared => ({ status: 1, log: '', report: 'policies=1' });
  const failed = trial([POLICY], { sql, compare: red });
  assert.equal(failed.passed, false);
  assert.ok(failed.said.includes('         could not be undone (psql ended with 3)'));

  const silent = { ...POLICY, undo: 'nothing' };
  const { passed, said } = trial([silent]);
  assert.equal(passed, false);
  assert.match(said[1] ?? '', /^WRONG {2}compare {2}is green: everything/);
});

test('an empty list is no proof', () => {
  assert.throws(() => trial([]), /no damages/);
});
