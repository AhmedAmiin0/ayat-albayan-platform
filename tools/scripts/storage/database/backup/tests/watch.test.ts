// Step «Tell the watcher»: the copy is safe already, so nothing here may turn the run red.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { runScript } from '../testing/run-script.ts';
import type { ScriptRun } from '../testing/run-script.types.ts';
import { assertNothingLeaked, TELLTALE, WATCH_URL } from '../testing/secrets.ts';

const watch = (curl: string, env: Record<string, string> = { WATCH_URL }): ScriptRun =>
  runScript('watch.sh', { env, programs: { curl } });

test('one call: ten seconds each, three tries in all', () => {
  const run = watch('exit 0');
  assert.equal(run.status, 0, run.log);
  assert.equal(run.calls.length, 1);
  const [name, ...args] = (run.calls[0] ?? '').split(' ');
  assert.equal(name, 'curl');
  assert.equal(args.at(-1), WATCH_URL);
  const flags = args.slice(0, -1).join(' ');
  assert.equal(flags, '--fail --max-time 10 --retry 2 --retry-delay 2 --retry-all-errors');
  assert.equal(run.log, 'the watcher knows about the new copy\n');
});

test('no watcher set up: nothing is called and nothing is said', () => {
  const unset: Record<string, string>[] = [{}, { WATCH_URL: '' }];
  for (const env of unset) {
    const run = watch('exit 0', env);
    assert.deepEqual([run.status, run.calls, run.log], [0, [], '']);
  }
});

test('no answer is a warning without the address, never red', () => {
  const run = watch(TELLTALE);
  assert.equal(run.status, 0, run.log);
  assert.match(run.log, /^::warning::.*docs\/backups\.md\)\n$/);
  assertNothingLeaked(run.log);
});

test('the answer of the watcher is thrown away', () => {
  const run = watch(TELLTALE.replace('exit 1', 'exit 0'));
  assert.equal(run.status, 0, run.log);
  assert.equal(run.calls.length, 1);
  assertNothingLeaked(run.log);
});
