import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { Comparison, Difference } from '../compare.types.ts';
import { linesOf, reportText } from '../report.ts';
import { ofTable } from '../names/index.ts';

const NOTHING: Comparison = {
  totals: { tables: 2, rows: 9, counters: 1, links: 3, rights: 4, rules: 5, outside: 6 },
  differences: [],
  counted: [],
  allowed: 0,
  leftOut: { rights: 0, roles: 0 },
};

const lost = (n: number): Difference => ({
  kind: 'rows',
  subject: ofTable('table', `public.t${n}`),
  fault: 'missing',
});

const many = (count: number): string[] => {
  const differences = Array.from({ length: count }, (_, n) => lost(n));
  return linesOf({ ...NOTHING, differences }, () => true).slice(5);
};

test('at most 40 differences are listed, the rest is a number', () => {
  assert.equal(many(40).length, 40);
  assert.deepEqual(many(40).at(-1), '- rows: table public.t39: missing');
  assert.equal(many(43).length, 41);
  assert.equal(many(43).at(-1), 'and 3 more');
});

test('what is only counted is told by type, never by name', () => {
  const counted: Comparison['counted'] = [
    { type: 'ACL', fault: 'missing' },
    { type: 'TABLE', fault: 'different' },
    { type: 'ACL', fault: 'extra' },
    { type: 'ACL', fault: 'missing' },
  ];
  const lines = linesOf({ ...NOTHING, counted, allowed: 2 }, () => false);
  assert.equal(
    lines[2],
    'in the schema auth only counted: ACL extra 1, ACL missing 2, TABLE different 1',
  );
  assert.equal(lines[3], 'allowed differences: 2');
  assert.equal(lines[4], 'the restored database is the copy: 0 differences');
});

test('the file for the check names every kind once, with its number', () => {
  const differences: Difference[] = [lost(1), { ...lost(2), kind: 'links' }, lost(3)];
  assert.equal(
    reportText(differences),
    'rows=2\ncounters=0\nlinks=1\nrights=0\npolicies=0\nrow_security=0\ntriggers=0\n' +
      'link_rules=0\nstructure=0\noutside=0\n',
  );
});
