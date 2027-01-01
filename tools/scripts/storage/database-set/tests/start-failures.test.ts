// start.sh when something goes wrong: it is red, says why and asks nothing more.
import assert from 'node:assert/strict';
import { existsSync, mkdirSync, mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { GOOD, runSet } from '../testing/run-set.ts';

test('no password in the log when docker fails, but the part that failed', () => {
  const docker = `case "$*" in
    *" up "*) cat "$SET_KEYS" >&2; echo "container ayat-database-rest-1 is unhealthy" >&2
      sed -n 's/^SET_PASSWORD_AUTH=//p' "$SET_KEYS" >&2; exit 1 ;;
  esac`;
  const { status, log, keys } = runSet('start.sh', { docker });
  assert.equal(status, 1);
  assert.match(log, /container ayat-database-rest-1 is unhealthy/);
  const { API_URL, SET_ISSUER, ...secrets } = keys;
  assert.ok(API_URL && SET_ISSUER);
  assert.deepEqual(
    Object.entries(secrets).filter(([, value]) => log.includes(value.replaceAll("'", ''))),
    [],
  );
});

test('red when a part does not become healthy, though the live table is there', () => {
  const docker = `case "$*" in *" up "*) exit 1 ;; esac\n${GOOD}`;
  const { status, calls, log } = runSet('start.sh', { docker });
  assert.equal(status, 1);
  assert.match(log, /::error::not every part became healthy/);
  assert.match(calls.at(-1) ?? '', / up -d --wait /);
});

test('red and no start when the settings of the image cannot be copied', () => {
  const { status, calls, log } = runSet('start.sh', {
    docker: `case "$1" in run) exit 1 ;; esac\n${GOOD}`,
  });
  assert.deepEqual([status, calls.length], [1, 1]);
  assert.match(log, /::error::the settings of the Postgres image cannot be copied/);
});

/** A folder of the data as an earlier start left it. */
function folderWith(...names: readonly string[]): string {
  const data = mkdtempSync(join(tmpdir(), 'database-set-data-'));
  mkdirSync(join(data, 'postgres'));
  for (const name of names) writeFileSync(join(data, name), '');
  return data;
}

test('the first good start leaves a mark, one that was cut off leaves none', () => {
  assert.ok(existsSync(join(runSet('start.sh').data, 'started')));
  for (const word of [' up ', 'to_regclass']) {
    const docker = `case "$*" in *"${word}"*) exit 1 ;; esac\n${GOOD}`;
    assert.ok(!existsSync(join(runSet('start.sh', { docker }).data, 'started')), word);
  }
});

test('a folder with a database but no mark is not started, and the way out is named', () => {
  const { status, calls, log } = runSet('start.sh', { env: { SET_DATA: folderWith() } });
  assert.deepEqual([status, calls], [1, []]);
  assert.match(log, /::error::.*no mark of a good start.*another empty folder.*README/);
  assert.equal(runSet('start.sh', { env: { SET_DATA: folderWith('started') } }).status, 0);
});

test('a start that failed before the database was made can simply be tried again', () => {
  const data = mkdtempSync(join(tmpdir(), 'database-set-data-'));
  const env = { SET_DATA: data };
  assert.equal(runSet('start.sh', { env, docker: 'exit 1' }).status, 1);
  assert.equal(runSet('start.sh', { env }).status, 0);
});
