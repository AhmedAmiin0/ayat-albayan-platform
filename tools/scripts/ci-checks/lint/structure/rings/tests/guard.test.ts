import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { tree } from './tree.ts';

const GUARD = fileURLToPath(new URL('../guard.ts', import.meta.url));
const LOOP = { 'a.ts': "import './b';", 'b.ts': "import './a';" };
const LINE = { 'a.ts': "import './b';", 'b.ts': 'export {};' };

function guard(cwd: string, base?: string): { status: number | null; stdout: string } {
  const { GUARD_BASE: _own, ...env } = process.env;
  const given = base === undefined ? env : { ...env, GUARD_BASE: base };
  return spawnSync(process.execPath, [GUARD], { cwd, env: given, encoding: 'utf8' });
}

test('a new loop fails and names its files', (t) => {
  const { status, stdout } = guard(tree(t, LOOP), tree(t, LINE));
  assert.equal(status, 1);
  assert.match(stdout, /apps\/api\/src\/a\.ts\n {2}apps\/api\/src\/b\.ts/);
  assert.match(stdout, /largest loop: 2 files, the base branch has 0/);
});

test('a loop the base branch has too passes', (t) => {
  assert.equal(guard(tree(t, LOOP), tree(t, LOOP)).status, 0);
});

test('without a base it only shows what is there', (t) => {
  const { status, stdout } = guard(tree(t, LOOP));
  assert.equal(status, 0);
  assert.equal(stdout, 'rings: 2\n');
});
