// The steps that only the check has, with stand-ins for the database. Each of them ends red when
// what it proves is not so: a proof that cannot fail proves nothing.
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { existsSync } from 'node:fs';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { LOCAL_URL, runRestore } from '../run-restore.ts';
import type { RestoreInput, RestoreRun } from '../run-restore.types.ts';

const NO_AGE = spawnSync('age', ['--version']).error ? 'age is not installed here' : false;
const DUMP = fileURLToPath(new URL('../../../backup/dump.sh', import.meta.url));
const NO_NIGHT = existsSync(DUMP) ? false : 'the scripts of the night are not in this branch yet';
const REAL_AGE = {
  age: 'exec "$(PATH="${PATH#*:}" command -v age)" "$@"',
  'age-keygen': 'exec "$(PATH="${PATH#*:}" command -v age-keygen)" "$@"',
};
const NEWER = '20991231235959_invented_newer.sql';

const step = (name: string, input: RestoreInput = {}): RestoreRun =>
  runRestore('testing/check.sh', { env: { TARGET_URL: LOCAL_URL }, ...input, args: [name] });

const textOf = (run: RestoreRun, path: string): string => {
  const text = run.file(`work/${path}`);
  assert.ok(text !== undefined, `${path} is missing: ${run.log}`);
  return text;
};

function keyOfThisRun(): { key: string; recipient: string } {
  const made = runRestore('key.sh', { programs: REAL_AGE });
  return { key: textOf(made, 'key.txt'), recipient: textOf(made, 'public/recipient.txt') };
}

/** Fails the first `times` starts of a database, then starts it. */
const startsAfter = (times: number): string =>
  `case "$*" in *"db start") echo x >> "$TRIAL/starts"
     [ "$(wc -l < "$TRIAL/starts")" -gt ${times} ] || { echo "port is taken"; exit 1; };; esac`;

test('an unknown step is red', () => {
  for (const name of ['', 'rowz', 'fail']) assert.notEqual(step(name).status, 0, name);
});

test('the source starts from all migrations, with one more try on an empty machine', () => {
  const good = step('source', { programs: { pnpm: startsAfter(0) } });
  assert.deepEqual([good.status, good.calls], [0, ['pnpm --filter @ab/db exec supabase db start']]);
  const second = step('source', { programs: { pnpm: startsAfter(1), sudo: '' } });
  assert.equal(second.status, 0, second.log);
  assert.deepEqual(
    second.calls.map((call) => call.replace(/^pnpm .* supabase /, '')),
    ['db start', 'sudo ss -tanp', 'stop --no-backup', 'db start'],
  );
  assert.equal(step('source', { programs: { pnpm: startsAfter(2), sudo: '' } }).status, 1);
});

test('the rows go in with every file, and an error in them is red and told', () => {
  const good = step('rows', { programs: { psql: '' } });
  assert.equal(good.status, 0, good.log);
  const files = [...good.calls.join().matchAll(/invented-\w+\.sql/g)].join(' ');
  assert.equal(files, 'invented-rows.sql invented-import.sql invented-keys.sql');
  assert.match(good.calls.join(), /ON_ERROR_STOP=1 /);
  const bad = step('rows', { programs: { psql: 'echo "ERROR: no such column" >&2; exit 3' } });
  assert.equal(bad.status, 3);
  assert.match(bad.log, /no such column/);
});

test('a newer migration that must never run is left behind, and the source is thrown away', () => {
  const run = step('leave', { programs: { pnpm: '' } });
  assert.equal(run.status, 0, run.log);
  assert.match(run.file(`migrations/${NEWER}`) ?? '', /raise exception/);
  assert.deepEqual(run.calls, ['pnpm --filter @ab/db exec supabase stop --no-backup']);
});

test('the target is right when the newer file is set aside and the sign-in tables are new', () => {
  const aside = { [`work/aside/${NEWER}`]: '' };
  const newest = { psql: 'echo 20261116120000' };
  const good = step('target', { files: aside, programs: newest });
  assert.equal(good.status, 0, good.log);

  const old = step('target', { files: aside, programs: { psql: 'echo 20260831180000' } });
  assert.equal(old.status, 1);
  assert.match(old.log, /AUTH_VERSION/);
  const forgotten = step('target', { programs: newest });
  assert.match(forgotten.log, /not set aside/);
  const there = { ...aside, [`migrations/${NEWER}`]: '' };
  assert.equal(step('target', { files: there, programs: newest }).status, 1);
});

test('the names of the saved keys are read out of the locked file', { skip: NO_AGE }, () => {
  const { key, recipient } = keyOfThisRun();
  const keys = '[{"name":"a:b","secret":"x\\ny"}, \n {"name":"c","secret":"z"}]\n';
  const locked = spawnSync('age', ['-a', '-r', recipient.trim()], {
    input: keys,
    encoding: 'utf8',
  });
  const sum = createHash('sha256').update(locked.stdout).digest('hex');
  const filesWith = (checksum: string): Record<string, string> => ({
    'work/key.txt': key,
    'work/vault/n.vault.age': locked.stdout,
    'work/vault/n.vault.age.sha256': `${checksum}  n.vault.age\n`,
  });
  const run = step('names', { files: filesWith(sum), programs: REAL_AGE });
  assert.equal(run.status, 0, run.log);
  assert.equal(run.file('work/names.txt'), 'a:b\nc\n');
  assert.equal(run.file('work/vault.json'), keys);
  const changed = step('names', { files: filesWith('0'.repeat(64)), programs: REAL_AGE });
  assert.notEqual(changed.status, 0);
});

test('the saved keys are put back twice and must be the same ones as before', () => {
  const files = { 'work/vault.json': '[]\n', 'work/keys-before.txt': 'a|1\nb|2\n' };
  const psql = (after: string): Record<string, string> => ({
    psql: `case "$*" in *vault-load.sql*) cat >> "$TRIAL/loaded";; *) printf '${after}';; esac`,
  });
  const good = step('vault', { files, programs: psql('a|1\\nb|2\\n') });
  assert.equal(good.status, 0, good.log);
  assert.equal(good.file('loaded'), '[]\n[]\n');
  for (const after of ['a|1\\n', 'a|1\\nb|3\\n', '']) {
    const bad = step('vault', { files, programs: psql(after) });
    assert.equal(bad.status, 1, after);
    assert.match(bad.log, /saved keys are not the same/);
  }
  const none = { ...files, 'work/keys-before.txt': '' };
  assert.equal(step('vault', { files: none, programs: psql('') }).status, 1);
});

test('a night is locked for an owner and for this run', { skip: NO_AGE || NO_NIGHT }, () => {
  const psql = `case "$*" in *count*) echo '1|1';; *json_agg*) echo '[1]';; *) echo 'a|1';; esac`;
  const run = step('night', {
    files: { 'work/public/recipient.txt': keyOfThisRun().recipient },
    programs: { ...REAL_AGE, pg_dump: 'echo PGDMP', psql },
  });
  assert.equal(run.status, 0, run.log);
  const name = textOf(run, 'night.txt')
    .replace(/^name=/, '')
    .trim();
  assert.match(name, /^ayat-db-/);
  for (const path of [`backup/${name}.dump.age`, `vault/${name}.vault.age`]) {
    assert.equal(textOf(run, path).match(/^-> X25519 /gm)?.length, 2, path);
    assert.match(textOf(run, `${path}.sha256`), /^[0-9a-f]{64} {2}ayat-db-/);
  }
  assert.equal(textOf(run, 'keys-before.txt'), 'a|1\n');
});
