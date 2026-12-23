// A copy for the check is taken by the nightly workflow's own step, never by a second recipe.
import assert from 'node:assert/strict';
import { chmodSync, mkdtempSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { takeCopy } from '../copy.mjs';

function copy({ older, pgDump = 'printf "PGDMP %s" "$*"' }) {
  const bin = mkdtempSync(join(tmpdir(), 'restore-bin-'));
  for (const [name, body] of Object.entries({ pg_dump: pgDump, age: 'cat' })) {
    writeFileSync(join(bin, name), `#!/bin/sh\n${body}\n`);
    chmodSync(join(bin, name), 0o755);
  }
  const dir = mkdtempSync(join(tmpdir(), 'restore-copy-'));
  const env = { PATH: `${bin}:${process.env.PATH}` };
  takeCopy({ dir, older, url: 'postgresql://local', recipient: 'age1abc', env, stdio: 'ignore' });
  const files = readdirSync(join(dir, 'backup')).sort();
  return { files, dump: readFileSync(join(dir, 'backup', files[0]), 'utf8') };
}

test('the workflow step takes the copy: its file name, its checksum, its dump options', () => {
  const { files, dump } = copy({ older: false });
  assert.match(files[0], /^ayat-db-\d{4}-\d{2}-\d{2}T\d{4}Z\.dump\.age$/);
  assert.equal(files[1], `${files[0]}.sha256`);
  assert.match(dump, /--dbname=postgresql:\/\/local .*--schema=public --schema=auth/);
});

test('an older copy has the options the workflow had before: no rights, no migration list', () => {
  const { dump } = copy({ older: true });
  const options = '--format=custom --no-owner --no-privileges --schema=public --schema=auth';
  assert.equal(dump, `PGDMP --dbname=postgresql://local ${options}`);
});

test('a failing dump is an error', () => {
  assert.throws(() => copy({ older: false, pgDump: 'exit 1' }), /Dump and encrypt/);
});
