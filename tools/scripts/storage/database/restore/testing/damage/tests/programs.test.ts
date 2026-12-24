// The way from the list to the real programs, with stand-ins for PostgreSQL: which text reaches
// psql, which files each script finds, and that open.sh itself refuses a thin copy.
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import type { Programs } from '../damage.types.ts';
import { LOCAL_URL } from '../../run-restore.ts';
import { thisMachine } from '../programs.ts';

const NO_AGE = spawnSync('age', ['--version']).error ? 'age is not installed here' : false;

interface Machine {
  readonly programs: Programs;
  readonly work: string;
}

/** A work folder like the one of the check, with these programs and scripts in it. */
function machine(files: Readonly<Record<string, string>>, scripts?: string): Machine {
  const work = mkdtempSync(join(tmpdir(), 'db-damage-'));
  for (const folder of ['bin', 'scripts', 'public']) mkdirSync(join(work, folder));
  for (const [path, body] of Object.entries(files))
    writeFileSync(join(work, path), body, { mode: 0o755 });
  const programs = thisMachine(
    { WORK: work, TARGET_URL: LOCAL_URL, PG_BIN: join(work, 'bin') },
    scripts ?? join(work, 'scripts'),
  );
  return { programs, work };
}

test('SQL runs as one transaction that stops at the first error, with the triggers off', () => {
  const { programs } = machine({ 'bin/psql': '#!/bin/sh\necho "$@"\ncat\nexit 3\n' });
  const { status, log } = programs.sql('drop policy p on t;');
  assert.equal(status, 3);
  const [call, ...text] = log.trim().split('\n');
  assert.equal(call, `-X -v ON_ERROR_STOP=1 --single-transaction --dbname=${LOCAL_URL} -f -`);
  assert.deepEqual(text, ['set session_replication_role = replica;', 'drop policy p on t;']);
});

test('the comparison writes its report for this run only', () => {
  const script = 'echo "seen by $TARGET_URL"; [ -e "$REPORT" ] || echo rows=1 > "$REPORT"; exit 1';
  const { programs } = machine({ 'scripts/compare.sh': script });
  for (const _ of [1, 2])
    assert.deepEqual(programs.compare(), {
      status: 1,
      log: `seen by ${LOCAL_URL}\n`,
      report: 'rows=1\n',
    });
});

test('a comparison that wrote no report has an empty one', () => {
  const { programs } = machine({ 'scripts/compare.sh': 'exit 1' });
  assert.equal(programs.compare().report, '');
});

test('the keys are looked for in the list without the lost name, and in no shorter one', () => {
  const { programs, work } = machine({
    'scripts/needs.sh': 'cat "$NAMES"; exit 1',
    'names.txt': 'a:one\na:one:more\nb:two\n',
  });
  assert.deepEqual(programs.needs('a:one'), { status: 1, log: 'a:one:more\nb:two\n' });
  assert.equal(readFileSync(join(work, 'names.txt'), 'utf8'), 'a:one\na:one:more\nb:two\n');
});

test('open.sh gets a locked copy of its own and refuses it', { skip: NO_AGE }, () => {
  const { programs, work } = machine(
    {
      // Its last argument is the file it writes.
      'bin/pg_dump': '#!/bin/sh\nfor file; do :; done; echo "$@" > "$file"\n',
      'bin/pg_restore': '#!/bin/sh\necho "7; 0 10 TABLE DATA auth users supabase_auth_admin"\n',
    },
    join(import.meta.dirname, '../../..'),
  );
  spawnSync('age-keygen', ['-o', join(work, 'key.txt')]);
  const { stdout } = spawnSync('age-keygen', ['-y', join(work, 'key.txt')], { encoding: 'utf8' });
  writeFileSync(join(work, 'public/recipient.txt'), stdout);
  writeFileSync(join(work, 'copy.dump'), 'the opened copy of the check');
  for (const _ of [1, 2]) {
    const { status, log } = programs.open(['--schema=public']);
    assert.equal(status, 1, log);
    assert.match(log, /this copy has no list of migrations/);
  }
  const made = readFileSync(join(work, 'thin/work/copy.dump'), 'utf8');
  const call = `--dbname=${LOCAL_URL} --format=custom --schema=public -f`;
  assert.equal(made, `${call} ${join(work, 'thin/plain.dump')}\n`);
  const whole = readFileSync(join(work, 'copy.dump'), 'utf8');
  assert.equal(whole, 'the opened copy of the check');
});

test('a copy that could not be made is told in the words of the program', () => {
  const { programs } = machine({
    'bin/pg_dump': '#!/bin/sh\necho "no connection" >&2\nexit 2\n',
    'public/recipient.txt': 'age1x',
  });
  const { status, log } = programs.open([]);
  assert.equal(status, 2);
  assert.match(log, /no connection/);
});
