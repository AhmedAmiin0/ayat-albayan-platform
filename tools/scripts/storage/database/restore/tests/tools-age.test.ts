// tools.sh and age: the package of Ubuntu is too old for the kind of key that locks the copies, so
// the program comes from its own release, and only as the very file that was looked at before.
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { dirname } from 'node:path';
import { test } from 'node:test';
import type { RestoreRun } from '../testing/run-restore.types.ts';
import { assertRed } from '../testing/telltale.ts';
import { tools } from '../testing/tools/index.ts';

const RELEASE = 'https://github.com/FiloSottile/age/releases/download/v1.4.0/age-v1.4.0-linux-';
const installs = (run: RestoreRun): string[] =>
  run.calls.filter((call) => call.startsWith('sudo install -m '));

const fetches = (run: RestoreRun): string[] => run.calls.filter((call) => call.startsWith('curl '));
const TO = / -o (\S+) (\S+)$/;

/** The folder of the fetched file is gone, whatever came of it. */
function assertSwept(run: RestoreRun): void {
  const [, file = '/'] = TO.exec(fetches(run).join()) ?? [];
  assert.match(file, /^\/.+\/age\.tar\.gz$/);
  assert.equal(existsSync(dirname(file)), false, `${dirname(file)} is still there`);
}

/** Red, and nothing of what came was unpacked, installed or handed to the later steps. */
function assertStopped(run: RestoreRun, sentence: RegExp): void {
  assertRed(run, sentence);
  assert.deepEqual(installs(run), []);
  assert.equal(run.file('env.txt'), undefined);
}

/** The sum that was asked for is that of the file which was fetched, and of no other. */
function assertChecked(run: RestoreRun, name: string, sum: string): void {
  const [fetched = '', ...others] = fetches(run);
  assert.deepEqual(others, []);
  assert.match(fetched, / --retry 3 --retry-all-errors /);
  assert.match(fetched, / --connect-timeout 20 --speed-time 20 --speed-limit 10000 /);
  const [, file = 'no file', address] = TO.exec(fetched) ?? [];
  assert.equal(address, `${RELEASE}${name}.tar.gz`);
  assert.equal(run.file('sum'), `${sum}  ${file}\n`);
}

test('each kind of computer gets its own file of the release, checked against its own sum', () => {
  for (const [machine, name, sum] of [
    ['x86_64', 'amd64', '63d2f666efd5456eff86c956449ecb322f2b6eb6c5a5af4714ebb318650867cd'],
    ['aarch64', 'arm64', '2d6f8a8c3eb30f365103993601a71fce71e57eeccf6a4c43c42192f899eab436'],
  ] as const) {
    const run = tools({}, { uname: `echo ${machine}` });
    assert.equal(run.status, 0, run.log);
    assertChecked(run, name, sum);
    assertSwept(run);
    assert.match(installs(run).join(), / 755 \S+\/age \S+\/age-keygen \/usr\/local\/bin$/);
    for (const program of ['age', 'age-keygen'])
      assert.equal(run.file(`installed/${program}`), `new ${program}\n`);
    assert.match(run.log, /^age v1\.4\.0$/m);
  }
});

test('a file with another sum is red and is not even unpacked', () => {
  const run = tools(
    { GITHUB_ENV: 'env.txt' },
    {
      curl: 'while [ "$1" != -o ]; do shift; done; echo "another file" > "$2"',
      sha256sum: 'exec "$(PATH="${PATH#*:}" command -v sha256sum)" "$@"',
      tar: '',
    },
  );
  assertStopped(run, /age that came is not the pinned one/);
  assert.ok(run.calls.some((call) => call.startsWith('sha256sum ')));
  assert.ok(run.calls.every((call) => !call.startsWith('tar ')));
  assertSwept(run);
});

test('a release that cannot be fetched is red with a line of its own', () => {
  const run = tools({ GITHUB_ENV: 'env.txt' }, { curl: 'exit 22' });
  assertStopped(run, /age could not be fetched/);
  assertSwept(run);
});

test('a computer without a pinned file installs nothing at all', () => {
  for (const machine of ['riscv64', 'i686']) {
    const run = tools({}, { uname: `echo ${machine}` });
    assertStopped(run, new RegExp(`no pinned age .*${machine}`));
    assert.deepEqual(run.calls, ['uname -m']);
  }
});

test('an older age or age-keygen that is found first is red, not a surprise at the lock', () => {
  for (const name of ['age', 'age-keygen']) {
    const run = tools({ GITHUB_ENV: 'env.txt' }, { [name]: 'echo 1.1.1' });
    assertRed(run, new RegExp(`another ${name} `));
    assert.equal(run.file('env.txt'), undefined);
  }
});
