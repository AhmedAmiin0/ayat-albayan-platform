import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { parse } from 'yaml';
import { addedMigrations } from '../gate.mjs';

const DIR = 'packages/db/supabase/migrations';
const read = (path) => readFileSync(new URL(`../../../../../../${path}`, import.meta.url), 'utf8');

test('the guards job runs pnpm guard:expand-only, and that script is this gate', () => {
  const steps = parse(read('.github/workflows/ci.yml')).jobs.guards.steps;
  assert.ok(steps.some((step) => step.run === 'pnpm guard:expand-only'));
  const script = '"guard:expand-only": "node tools/scripts/ci-checks/deploy/expand-only/gate.mjs"';
  assert.ok(read('package.json').includes(script));
});
const tree = (...names) => names.map((name) => `${DIR}/${name}\n`).join('');

test('a migration is added when the base commit does not have its path', () => {
  const trees = {
    base: tree('a.sql', 'b.sql'),
    HEAD: tree('a.sql', 'c.sql', 'README.md'),
  };
  const git = (command, flag, rev) => trees[rev];
  assert.deepEqual(addedMigrations(git, 'base'), [`${DIR}/c.sql`]);
});

test('a branch that adds no migration has none to check', () => {
  const same = tree('a.sql');
  assert.deepEqual(addedMigrations(() => same, 'base'), []);
});
