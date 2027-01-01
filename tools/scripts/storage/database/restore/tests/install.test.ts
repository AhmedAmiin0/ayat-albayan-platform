// install.sh: zod and the Supabase program, and nothing else from npm beside the opened copy.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { dirname } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { runRestore } from '../testing/run-restore.ts';
import type { RestoreRun } from '../testing/run-restore.types.ts';
import { assertRed } from '../testing/telltale.ts';

const REPO = fileURLToPath(new URL('../../../../../../', import.meta.url));
const CLI = 'checkout/packages/db/node_modules/.bin/supabase';
const ARCHIVE = 'the archive of the program';
const print = (text: string): string => createHash('sha512').update(text).digest('base64');
const pin = (arch: string, hash: string): string =>
  [
    `  '@supabase/cli-linux-${arch}-musl@2.9.0':`,
    `    resolution: {integrity: sha512-${print('musl')}}`,
    '',
    `  '@supabase/cli-linux-${arch}@2.9.1':`,
    `    resolution: {integrity: sha512-${hash}}`,
    '    cpu: [x64]',
    '',
  ].join('\n');

// The archive is a word here, so tar is a stand-in too: it makes the program that the word names.
const PROGRAMS = {
  uname: 'echo x86_64',
  pnpm: 'pwd > "$TRIAL/installed.in"',
  curl: `for file; do :; done; [ "$1" = -fsSL ] && printf '%s' "${ARCHIVE}" > "$file"`,
  tar: 'mkdir -p "$4/bin"; echo "echo 2.9.1" > "$4/bin/supabase"; chmod +x "$4/bin/supabase"',
};
const install = (lock: string, programs = {}, files = {}): RestoreRun =>
  runRestore('install.sh', {
    env: { CHECKOUT: 'checkout' },
    files: { 'checkout/packages/db/.keep': '', 'checkout/pnpm-lock.yaml': lock, ...files },
    programs: { ...PROGRAMS, ...programs },
  });
const called = (run: RestoreRun, name: string): string[] =>
  run.calls.filter((call) => call.startsWith(`${name} `));

test('from npm come the packages that run here, and none runs a program of its own', () => {
  const run = install(pin('x64', print(ARCHIVE)));
  assert.equal(run.status, 0, run.log);
  assert.deepEqual(called(run, 'pnpm'), [
    'pnpm i --frozen-lockfile --ignore-scripts --prod --filter @ab/scripts',
  ]);
  assert.equal(run.file('installed.in'), `${run.folder}/checkout\n`);
  assert.equal(run.file(CLI), 'echo 2.9.1\n');
});

test('the Supabase program is the one of the lock file, for this computer', () => {
  for (const [machine, arch] of Object.entries({
    x86_64: 'x64',
    aarch64: 'arm64',
    arm64: 'arm64',
  })) {
    const run = install(pin(arch, print(ARCHIVE)), { uname: `echo ${machine}` });
    assert.equal(run.status, 0, run.log);
    const [call = '', ...others] = called(run, 'curl');
    assert.deepEqual(others, []);
    const name = `@supabase/cli-linux-${arch}/-/cli-linux-${arch}-2.9.1.tgz`;
    assert.ok(call.includes(` https://registry.npmjs.org/${name} `), call);
  }
});

test('an archive with another print is not unpacked', () => {
  const run = install(pin('x64', print('something else')));
  assertRed(run, /not the one of pnpm-lock\.yaml/);
  assert.deepEqual(called(run, 'tar'), []);
  assert.equal(run.file(CLI), undefined);
});

test('no line in the lock file, no such computer, no answer of npm: red, nothing is unpacked', () => {
  const lock = pin('x64', print(ARCHIVE));
  const faults: [RestoreRun, RegExp][] = [
    [install('packages: {}\n'), /pnpm-lock\.yaml/],
    [install(lock, { uname: 'echo riscv64' }), /pnpm-lock\.yaml/],
    [install(lock, { curl: 'exit 22' }), /could not be fetched/],
    [install(lock, { pnpm: 'exit 1' }), /zod/],
  ];
  for (const [run, reason] of faults) {
    assertRed(run, reason);
    assert.deepEqual(called(run, 'tar'), []);
  }
});

const standing = (version: string): Record<string, string> => ({
  pnpm: `mkdir -p "$TRIAL/${dirname(CLI)}" && printf '#!/bin/sh\\necho ${version}\\n' > "$TRIAL/${CLI}"
    chmod +x "$TRIAL/${CLI}"`,
});

test('a program that stands there stays when it is the right one, and the number is the last line', () => {
  const lock = pin('x64', print(ARCHIVE));
  const kept = install(lock, standing('2.9.1'));
  assert.deepEqual([kept.status, called(kept, 'curl')], [0, []], kept.log);
  const old = install(lock, standing('2.8.0'));
  assert.deepEqual([old.status, called(old, 'curl').length], [0, 1], old.log);
  for (const run of [kept, old, install(lock)]) assert.match(run.log, /(?:^|\n)2\.9\.1\n$/);
});

test('the real lock file has the lines that are looked for', () => {
  const lock = readFileSync(`${REPO}pnpm-lock.yaml`, 'utf8');
  for (const arch of ['x64', 'arm64'])
    assert.match(
      lock,
      new RegExp(
        `^ {2}'@supabase/cli-linux-${arch}@[0-9.]+':\\n {4}resolution: \\{integrity: sha512-`,
        'm',
      ),
    );
});
