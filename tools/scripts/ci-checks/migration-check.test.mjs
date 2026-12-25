import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { DIR, checkAll, checkNames, lintSql, removedMigrations } from './migration-check.mjs';

test('checkNames accepts ordered unique names', () => {
  assert.deepEqual(checkNames(['20261001000001_a.sql', '20261001000002_b.sql']), []);
});

test('checkNames flags a bad name and a duplicate number', () => {
  const e = checkNames(['001_a.sql', '20261001000001_a.sql', '20261001000001_b.sql']);
  assert.equal(e.length, 2);
  assert.match(e[0], /name must be/);
  assert.match(e[1], /duplicate migration number/);
});

test('checkNames flags a new migration older than the latest on base', () => {
  const base = ['20261001000001_a.sql', '20261001000005_c.sql'];
  const e = checkNames([...base, '20261001000003_b.sql'], base);
  assert.equal(e.length, 1);
  assert.match(e[0], /sorts before/);
  assert.deepEqual(checkNames([...base, '20261001000006_d.sql'], base), []);
});

test('lintSql accepts dollar-quoted bodies, strings and comments with odd characters', () => {
  const sql = "-- a ( comment\ncreate function f() returns int as $$ begin return (1; end $$ language plpgsql;\ninsert into t values ('it''s (x');\n";
  assert.deepEqual(lintSql('x.sql', sql), []);
});

test('lintSql flags empty, unbalanced and unterminated SQL', () => {
  assert.match(lintSql('e.sql', '  ')[0], /empty/);
  assert.match(lintSql('p.sql', 'select (1;')[0], /parentheses/);
  assert.match(lintSql('d.sql', 'do $$ begin null; end;')[0], /dollar/);
  assert.match(lintSql('s.sql', "select 'a;")[0], /string/);
  assert.match(lintSql('t.sql', 'select 1')[0], /end with/);
});

test('checkAll only lints added files', () => {
  const read = (f) => (f === 'b.sql' ? 'select (' : '');
  const e = checkAll({ files: ['a.sql', 'b.sql'], baseFiles: ['a.sql'], read });
  assert.ok(e.some((x) => x.startsWith('b.sql: unbalanced')));
  assert.ok(!e.some((x) => x.startsWith('a.sql: empty')));
});

test('a deleted migration that is on develop is named', () => {
  const fork = ['20261001000001_a.sql', '20261001000002_b.sql'];
  const removed = removedMigrations(['20261001000001_a.sql'], fork);
  assert.equal(removed.length, 1);
  assert.match(removed[0], /^20261001000002_b\.sql: .*deleted/);
  assert.deepEqual(removedMigrations(fork, fork), []);
});

test('a renamed migration counts as deleted', () => {
  const removed = removedMigrations(['20261001000009_a.sql'], ['20261001000001_a.sql']);
  assert.match(removed[0], /^20261001000001_a\.sql/);
});

test('a migration added and removed inside the branch is fine', () => {
  const fork = ['20261001000001_a.sql'];
  assert.deepEqual(removedMigrations([...fork, '20261001000003_c.sql'], fork), []);
  assert.deepEqual(removedMigrations(fork, fork), []);
});

test('the repository migrations have valid, unique, ordered names', () => {
  const files = readdirSync(fileURLToPath(new URL(`../../../${DIR}`, import.meta.url))).sort();
  assert.deepEqual(checkNames(files), []);
});

const SCRIPT = fileURLToPath(new URL('./migration-check.mjs', import.meta.url));

/** A repository of its own, on `work`, a branch that left `develop` after two migrations. */
function branchedRepo(t) {
  const dir = mkdtempSync(join(tmpdir(), 'migration-check-'));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  const git = (...args) => execFileSync('git', args, { cwd: dir, encoding: 'utf8' });
  const commit = () => { git('add', '-A'); git('commit', '-qm', 'step'); };
  const add = (name) => { writeFileSync(join(dir, DIR, name), 'select 1;\n'); commit(); };
  const remove = (name) => { rmSync(join(dir, DIR, name)); commit(); };
  const check = () => spawnSync('node', [SCRIPT, 'develop'], { cwd: dir, encoding: 'utf8' });
  mkdirSync(join(dir, DIR), { recursive: true });
  git('init', '-q', '-b', 'develop');
  git('config', 'user.name', 'Test');
  git('config', 'user.email', 'test@example.com');
  add('20261001000001_a.sql');
  add('20261001000002_b.sql');
  git('checkout', '-qb', 'work');
  return { git, add, remove, check };
}

test('the check fails a branch that deleted a migration, and names the file', (t) => {
  const repo = branchedRepo(t);
  repo.remove('20261001000002_b.sql');
  const { status, stderr } = repo.check();
  assert.match(stderr, /^::error::20261001000002_b\.sql: deleted or renamed[^\n]*\n$/);
  assert.equal(status, 1);
});

test('the check passes a branch that lacks a migration develop gained after it left', (t) => {
  const repo = branchedRepo(t);
  repo.git('checkout', '-q', 'develop');
  repo.add('20261001000003_c.sql');
  repo.git('checkout', '-q', 'work');
  const { status, stdout, stderr } = repo.check();
  assert.equal(stderr, '');
  assert.equal(stdout, '2 migrations, 0 new, 0 problems\n');
  assert.equal(status, 0);
});
