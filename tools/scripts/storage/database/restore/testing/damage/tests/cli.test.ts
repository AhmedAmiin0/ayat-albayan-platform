// The program itself: it must never end green when it could not even begin.
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { LOCAL_URL, TARGET_URL } from '../../run-restore.ts';

const CLI = fileURLToPath(new URL('../cli.ts', import.meta.url));

function startWith(env: Readonly<Record<string, string>>): { status: number | null; log: string } {
  const run = spawnSync(process.execPath, ['--import', 'tsx', CLI], {
    env: { PATH: process.env.PATH, ...env },
    encoding: 'utf8',
  });
  return { status: run.status, log: `${run.stdout}${run.stderr}` };
}

test('without the address or the work folder it stops', () => {
  const { status, log } = startWith({ TARGET_URL: LOCAL_URL });
  assert.equal(status, 1);
  assert.match(log, /WORK/);
});

test('it breaks no database but the local one, and does not tell the address', () => {
  const { status, log } = startWith({ WORK: '/tmp', TARGET_URL });
  assert.equal(status, 1);
  assert.match(log, /TARGET_URL/);
  assert.doesNotMatch(log, /s3cret-pass|db\.example\.com/);
});

test('without its helpers in the database it breaks nothing and stops', () => {
  const work = mkdtempSync(join(tmpdir(), 'db-damage-'));
  mkdirSync(join(work, 'bin'));
  const psql = '#!/bin/sh\necho "asked: $(cat | grep -c "damage.take")" >&2\nexit 2\n';
  writeFileSync(join(work, 'bin/psql'), psql, { mode: 0o755 });
  const { status, log } = startWith({
    WORK: work,
    TARGET_URL: LOCAL_URL,
    PG_BIN: join(work, 'bin'),
  });
  assert.equal(status, 1);
  assert.match(log, /the helpers of the damages cannot be made/);
  assert.equal(log.match(/asked: [1-9]/g)?.length, 1);
});
