import assert from 'node:assert/strict';
import { test } from 'node:test';
import { planMigrations } from '../index.ts';

const [ONE, TWO, THREE, FOUR] = [
  '20261201000100_one.sql',
  '20261202000100_two.sql',
  '20261203000100_three_and_more.sql',
  '20261204000100_four.sql',
] as const;
const FILES = [ONE, TWO, THREE, FOUR];
const versions = (...files: string[]): string[] => files.map((file) => file.slice(0, 14));

test('a copy that is level with the checkout sets nothing aside', () => {
  const plan = planMigrations({ applied: versions(...FILES), files: FILES });
  assert.deepEqual(plan, { aside: [], early: [], unknown: [] });
});

test('files that are newer than the copy are set aside', () => {
  const plan = planMigrations({ applied: versions(ONE, TWO), files: FILES });
  assert.deepEqual(plan, { aside: [THREE, FOUR], early: [], unknown: [] });
});

test('a file from the middle that the copy lacks is set aside too, and named as early', () => {
  const plan = planMigrations({ applied: versions(THREE, ONE), files: [FOUR, TWO, THREE, ONE] });
  assert.deepEqual(plan, { aside: [TWO, FOUR], early: [TWO], unknown: [] });
});

test('a version of the copy without a file is unknown', () => {
  const applied = [...versions(ONE), '20261130000100', '20261205000100'];
  const plan = planMigrations({ applied, files: [ONE, TWO] });
  assert.deepEqual(plan, {
    aside: [TWO],
    early: [TWO],
    unknown: ['20261130000100', '20261205000100'],
  });
});

test('only what the Supabase CLI takes for a migration is looked at', () => {
  const others = [
    'README.md',
    '.gitkeep',
    '',
    'seed.sql',
    '20261209000100.sql',
    'x_20261209_a.sql',
  ];
  const plan = planMigrations({ applied: versions(ONE), files: [...others, ONE] });
  assert.deepEqual(plan, { aside: [], early: [], unknown: [] });
});

test('without any file every version is unknown', () => {
  const plan = planMigrations({ applied: versions(ONE, TWO), files: [] });
  assert.deepEqual(plan.unknown, versions(ONE, TWO));
});
