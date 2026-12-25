import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { run } from '../cli.ts';
import { aReview, REVIEWER, STARTED } from '../testing/gate.builder.ts';

const CLI = fileURLToPath(new URL('../cli.ts', import.meta.url));

function gathered(over: Record<string, unknown> = {}) {
  const dir = mkdtempSync(join(tmpdir(), 'review-gate-'));
  const { log, issues, pulls } = aReview();
  for (const [name, value] of Object.entries({ log, issues, pulls, ...over }))
    writeFileSync(join(dir, `${name}.json`), JSON.stringify(value));
  return { dir, env: { EXECUTION_FILE: join(dir, 'log.json'), REVIEWER, STARTED } };
}
const exitCode = ({ dir, env }: ReturnType<typeof gathered>) =>
  spawnSync(process.execPath, [CLI, dir], { env: { ...process.env, ...env } }).status;

test('a finished review passes; one that left nothing fails the step and says why', () => {
  const good = gathered();
  assert.deepEqual(run(good.dir, good.env), []);
  assert.equal(exitCode(good), 0);
  const empty = gathered({ issues: [] });
  assert.deepEqual(run(empty.dir, empty.env), [
    '::error title=Not reviewed::it left no inline comment and no «## Code review» comment',
  ]);
  assert.equal(exitCode(empty), 1);
});

test('a review that never started has no run log, fails and says what to do', () => {
  const { dir, env } = gathered();
  const skipped = { dir, env: { ...env, EXECUTION_FILE: '' } };
  assert.match(run(dir, skipped.env).join('\n'), /did not start.*claude-code-review\.yml/);
  assert.equal(exitCode(skipped), 1);
});

test('the other messages of a run log are let through, whatever their shape', () => {
  const { log } = aReview();
  const others = [
    { type: 'system', subtype: 'init', tools: ['Bash'] },
    { type: 'user', message: { content: 'plain text' }, tool_use_result: 'plain text' },
    { type: 'assistant', message: { content: [{ type: 'tool_use', input: { command: 1 } }] } },
    { type: 'result', subtype: 'success' },
  ];
  const { dir, env } = gathered({ log: [...others, ...log] });
  assert.deepEqual(run(dir, env), []);
});

test('comments or an environment of the wrong shape fail loudly', () => {
  const bad = gathered({ issues: [{ id: 1 }] });
  assert.throws(() => run(bad.dir, bad.env));
  const { dir, env } = gathered();
  assert.throws(() => run(dir, { ...env, STARTED: '' }));
  assert.throws(() => run(dir, { ...env, REVIEWER: '' }));
});
