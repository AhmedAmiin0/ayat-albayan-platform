// What «the same access rights» means to the restore check: every section, line by line.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { differences, emptySections, report } from '../compare.mjs';

const SOURCE = { rights: ['f(): authenticated', 'g(): anon'], rows: ['public.students 3'] };

test('equal databases have no differences, whatever the order of the lines', () => {
  const target = { rows: ['public.students 3'], rights: ['g(): anon', 'f(): authenticated'] };
  assert.deepEqual(differences(SOURCE, target), []);
});

test('a right the source does not have is a difference, and so is one that was lost', () => {
  const target = { rights: ['f(): anon, authenticated'], rows: ['public.students 3'] };
  assert.deepEqual(differences(SOURCE, target), [
    {
      section: 'rights',
      missing: ['f(): authenticated', 'g(): anon'],
      extra: ['f(): anon, authenticated'],
    },
  ]);
});

test('a section the target lacks counts as empty', () => {
  assert.deepEqual(differences(SOURCE, { rights: SOURCE.rights }), [
    { section: 'rows', missing: ['public.students 3'], extra: [] },
  ]);
});

test('a source with an empty section proves nothing about it: it is named', () => {
  assert.deepEqual(emptySections(SOURCE), []);
  assert.deepEqual(emptySections({ rights: [], rows: ['a 1'] }), ['rights']);
});

test('the report gives the size of each difference and only its first lines', () => {
  const extra = Array.from({ length: 30 }, (_, i) => `f${i}(): anon`);
  const text = report([{ section: 'rights', missing: [], extra }]);
  assert.match(text, /rights: 0 only in the source, 30 only in the restored database/);
  assert.match(text, /> f0\(\): anon/);
  assert.match(text, /18 more/);
  assert.doesNotMatch(text, /f29/);
});
