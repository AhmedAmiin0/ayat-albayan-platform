// ci.yml runs the restore check on the database the e2e job started, and starts that job whenever
// the restore page or the check changes.
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { chmodSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { parse } from 'yaml';

const ROOT = fileURLToPath(new URL('../../../../../../', import.meta.url));
const read = (path) => readFileSync(join(ROOT, path), 'utf8');
const { jobs } = parse(read('.github/workflows/ci.yml'));
const steps = jobs.e2e.steps;
const CHECK = 'node tools/scripts/ci-checks/deploy/db-restore/run.mjs';
const at = steps.findIndex((step) => step.run?.includes(CHECK));

/** The `changes` step's own script on a pull request that touches `files`. */
function changes(...files) {
  const dir = mkdtempSync(join(tmpdir(), 'ci-changes-'));
  const list = files.map((file) => `'${file}'`).join(' ');
  writeFileSync(join(dir, 'git'), `#!/bin/sh\n[ "$1" = diff ] && printf '%s\\n' ${list}\nexit 0\n`);
  chmodSync(join(dir, 'git'), 0o755);
  const out = join(dir, 'out');
  const env = { PATH: `${dir}:${process.env.PATH}`, GITHUB_OUTPUT: out, BASE_REF: 'develop' };
  const { run } = jobs.changes.steps.find((step) => step.id === 'diff');
  execFileSync('bash', ['-eo', 'pipefail', '-c', run], {
    env: { ...env, EVENT: 'pull_request' },
    stdio: 'ignore',
  });
  return Object.fromEntries(
    readFileSync(out, 'utf8')
      .trim()
      .split('\n')
      .map((line) => line.split('=')),
  );
}

test('the check runs after the journeys of the single-line shard, on the data they left', () => {
  assert.ok(at > steps.findIndex((step) => step.name === 'e2e'));
  assert.equal(steps[at].if, "matrix.shard == 'single'");
  assert.equal(steps[at]['continue-on-error'], undefined);
});

test('the scratch database has its own ports, reserved before anything opens a socket', () => {
  const reserved = steps[0].run
    .match(/ports=(\d+)-(\d+),(\d+)-(\d+)$/)
    .slice(1)
    .map(Number);
  const ports = [...read('docs/backups.md').matchAll(/^ *(?:shadow_)?port = (\d+)$/gm)];
  assert.equal(ports.length, 2);
  for (const [, port] of ports) {
    assert.ok(Number(port) >= reserved[2] && Number(port) <= reserved[3], port);
    assert.ok(Number(port) > reserved[1], `${port} belongs to the e2e database`);
  }
});

test('a change to the restore page or to the check starts it', () => {
  for (const file of ['docs/backups.md', `${CHECK.slice('node '.length)}`]) {
    const { e2e, code } = changes(file);
    assert.deepEqual({ file, e2e, code }, { file, e2e: 'true', code: 'true' });
  }
});

test('any other page or script still skips the e2e machines', () => {
  assert.equal(changes('docs/12-mobile.md').e2e, 'false');
  assert.equal(changes('tools/scripts/ci-checks/folder-cap.mjs').e2e, 'false');
});
