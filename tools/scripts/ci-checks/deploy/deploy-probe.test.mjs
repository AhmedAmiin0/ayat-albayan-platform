// deploy/staging/deploy-probe.sh (docs/09 «Deploy probe»): counts the requests that fail while a
// deploy rolls, per target, and only reports. Runs the real script against a fake curl (codes by
// URL) and a sleep that returns at once, in a scratch folder.
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import * as fs from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';

const script = fileURLToPath(new URL('../../../../deploy/staging/deploy-probe.sh', import.meta.url));

// Probe requests (-w) print a code: /health answers 502 on its 2nd and 3rd call when FLAKY is set,
// an «unreachable» host nothing (000). Without -w it is the start's read of index.html.
const CURL = `#!/bin/sh
echo "$*" >> "$FAKE/calls"
url=; for a in "$@"; do case $a in http*) url=$a ;; esac; done
case "$*" in *http_code*) ;; *) echo '<script src="/assets/index-abc.js"></script>'; exit 0 ;; esac
n=$(grep -c -F -- "$url" "$FAKE/calls")
code=200
case $url in
  *unreachable*) printf 000; exit 7 ;;
  */health) [ -z "$FLAKY" ] || [ "$n" -lt 2 ] || [ "$n" -gt 3 ] || code=502 ;;
esac
printf %s "$code"
`;

function probe(env = {}) {
  const dir = fs.mkdtempSync(join(tmpdir(), 'probe-'));
  const fake = join(dir, '.fake');
  fs.mkdirSync(fake);
  fs.copyFileSync(script, join(dir, 'deploy-probe.sh'));
  fs.writeFileSync(join(fake, 'curl'), CURL);
  fs.writeFileSync(join(fake, 'sleep'), '#!/bin/sh\nexec /bin/sleep 0.01\n');
  for (const b of ['curl', 'sleep']) fs.chmodSync(join(fake, b), 0o755);
  const vars = { ...process.env, FAKE: fake, FLAKY: '', PATH: `${fake}:${process.env.PATH}`, ...env };
  const sh = (...args) =>
    execFileSync('sh', [join(dir, 'deploy-probe.sh'), ...args], { env: vars }).toString();
  const file = (p) => join(dir, '.probe', p);
  const lines = () => (fs.existsSync(file('log')) ? fs.readFileSync(file('log'), 'utf8') : '');
  return { sh, file, lines, pid: () => Number(fs.readFileSync(file('pid'), 'utf8')) };
}

/** Running, not ended (an ended loop may stay a zombie until init reaps it). */
const alive = (pid) => {
  try {
    return !/\) Z /.test(fs.readFileSync(`/proc/${pid}/stat`, 'utf8'));
  } catch {
    return false;
  }
};

const until = (ok) => {
  for (let i = 0; i < 200 && !ok(); i++) execFileSync('sleep', ['0.05']);
};
const totals = (out) => /^probe: total=(\d+) failed=(\d+)$/m.exec(out)?.slice(1).map(Number);

test('counts each target and the failed answers, then the totals', () => {
  const p = probe({ FLAKY: '1' });
  const started = p.sh('start', 'https://app.example.com');
  assert.match(started, /127\.0\.0\.1:3110\/health/);
  assert.match(started, /app\.example\.com\/assets\/index-abc\.js/, 'one asset of the live build');
  until(() => p.lines().split('\n').length > 20);
  const out = p.sh('stop');
  assert.match(out, /^probe: 127\.0\.0\.1:3110\/health \d+ requests, 2 failed \(/m);
  for (const t of ['127.0.0.1:3110/i18n/ar/overrides', 'app.example.com/'])
    assert.match(out, new RegExp(`^probe: ${t.replaceAll('.', '\\.')} \\d+ requests, 0 failed$`, 'm'));
  const [total, failed] = totals(out);
  assert.ok(total > 8, out);
  assert.equal(failed, 2);
  until(() => !alive(p.pid()));
  assert.equal(alive(p.pid()), false, 'stopped');
});

test('a host this server cannot reach at the start is left out, not counted as failing', () => {
  const p = probe();
  assert.match(p.sh('start', 'https://unreachable.example.com'), /left out/);
  until(() => p.lines().length > 0);
  const out = p.sh('stop');
  assert.doesNotMatch(out, /unreachable/);
  assert.equal(totals(out)[1], 0);
});

test('the loop ends by itself after PROBE_MAX_SECONDS (a cancelled job never stops it)', () => {
  const p = probe({ PROBE_MAX_SECONDS: '2' });
  p.sh('start');
  until(() => !alive(p.pid()));
  assert.equal(alive(p.pid()), false);
  assert.ok(totals(p.sh('stop'))[0] > 0);
});

test('a new start ends the older loop', () => {
  const p = probe();
  p.sh('start');
  const first = p.pid();
  p.sh('start');
  until(() => !alive(first));
  assert.equal(alive(first), false);
  p.sh('stop');
});

test('stop with no probe running says so and still prints empty totals', () => {
  const out = probe().sh('stop');
  assert.match(out, /probe: not running/);
  assert.deepEqual(totals(out), [0, 0]);
});
