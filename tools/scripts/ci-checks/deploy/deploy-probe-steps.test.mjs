// deploy-staging's probe steps (docs/09 «Deploy probe»): started before the roll, stopped after the
// web swaps even when the roll failed, and never able to fail a deploy. The stop step's own script
// runs with a fake ssh that prints what the server's probe would.
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import * as fs from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { parse } from 'yaml';

const read = (p) => fs.readFileSync(fileURLToPath(new URL(`../../../../${p}`, import.meta.url)), 'utf8');
const steps = parse(read('.github/workflows/deploy-staging.yml')).jobs.deploy.steps;
const index = (name) => steps.findIndex((s) => s.name === name);
const start = steps.find((s) => s.id === 'probe');
const stop = steps.find((s) => s.name === 'Stop the deploy probe');

/** Runs the stop step; the fake ssh prints `answer` and exits with `code`. */
function runStop(answer, code = 0) {
  const dir = fs.mkdtempSync(join(tmpdir(), 'probe-step-'));
  fs.writeFileSync(join(dir, 'answer'), answer);
  fs.writeFileSync(join(dir, 'ssh'), `#!/bin/sh\ncat "${dir}/answer"\nexit ${code}\n`);
  fs.chmodSync(join(dir, 'ssh'), 0o755);
  const summary = join(dir, 'summary.md');
  const env = { ...process.env, PATH: `${dir}:${process.env.PATH}`, GITHUB_STEP_SUMMARY: summary };
  const out = execFileSync('bash', ['-eo', 'pipefail', '-c', stop.run], { env }).toString();
  return { out, summary: fs.readFileSync(summary, 'utf8') };
}

test('the probe starts before the roll (and the env-only restart) and stops after the web swaps', () => {
  const at = index(start.name);
  assert.ok(at >= 0 && at < index('Swap in and roll the API (one build, one container at a time)'));
  assert.ok(at < index('Restart the API with the new .env'));
  assert.ok(index(stop.name) > index('Upload the web app (atomic swap)'));
  assert.ok(index(stop.name) < index('Health check'));
});

test('a probe that cannot start or stop never fails or skips the deploy', () => {
  assert.equal(start['continue-on-error'], true);
  assert.equal(start.if, undefined, 'also on an env-only run');
  assert.equal(stop['continue-on-error'], true);
  assert.match(stop.if, /always\(\)/, 'stopped when the roll failed too');
  assert.match(stop.if, /steps\.probe\.outcome == 'success'/, 'only a probe that started');
  assert.match(start.run, /deploy\/staging\/deploy-probe\.sh/);
  assert.match(start.run, /deploy-probe\.sh start \$STAFF_ORIGIN \$FAMILY_ORIGIN/);
  assert.doesNotThrow(() => runStop('ssh: connect to host target: Connection refused\n', 255));
});

test('failed requests: a warning in the log and the totals in the step summary', () => {
  const r = runStop('probe: 127.0.0.1:3110/health 900 requests, 3 failed\nprobe: total=900 failed=3\n');
  assert.match(r.out, /^::warning::.*3 failed requests/m);
  assert.match(r.summary, /### Deploy probe/);
  assert.match(r.summary, /probe: total=900 failed=3/);
});

test('no failed request: no warning, the totals still in the summary', () => {
  const r = runStop('probe: total=900 failed=0\n');
  assert.doesNotMatch(r.out, /::warning::/);
  assert.match(r.summary, /probe: total=900 failed=0/);
});
