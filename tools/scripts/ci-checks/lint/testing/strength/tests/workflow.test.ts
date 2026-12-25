import assert from 'node:assert/strict';
import { globSync, readFileSync } from 'node:fs';
import { dirname, matchesGlob } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { parse } from 'yaml';
import { z } from 'zod';

const root = fileURLToPath(new URL('../../../../../../../', import.meta.url));
const matrix = z.object({ workspace: z.string().array() });
const night = z.object({ strategy: z.object({ matrix }) });
const step = z.object({ run: z.string().optional(), if: z.string().optional() });
const workflow = z
  .object({
    on: z.object({ pull_request: z.object({ paths: z.string().array() }) }),
    jobs: z.object({ all: night, changed: z.object({ steps: step.array() }) }),
  })
  .parse(parse(readFileSync(`${root}.github/workflows/test-strength.yml`, 'utf8')));

const configured = globSync('{apps,packages}/*/stryker.config.mjs', { cwd: root }).map(dirname);

test('the night run covers every workspace that has mutation tests', () => {
  assert.ok(configured.length >= 8);
  assert.deepEqual(workflow.jobs.all.strategy.matrix.workspace, configured.toSorted());
});

test('each of them runs under the one script name', () => {
  const scripts = z.object({ scripts: z.record(z.string(), z.string()) });
  for (const workspace of configured) {
    const text = readFileSync(`${root}${workspace}/package.json`, 'utf8');
    assert.equal(scripts.parse(JSON.parse(text)).scripts.mutation, 'stryker run', workspace);
  }
});

test('on a pull request nothing is installed or run before the look at what it changes', () => {
  const { steps } = workflow.jobs.changed;
  const look = steps.findIndex(({ run }) => run?.includes('strength/any-logic.ts') === true);
  assert.ok(look > 0);
  assert.deepEqual(
    steps.slice(0, look).filter(({ run }) => run !== undefined),
    [],
  );
  for (const { if: when } of steps.slice(look + 1)) {
    assert.match(when ?? '', /steps\.look\.outputs\.logic == 'true'/);
  }
});

test('a pull request that takes away only a test starts it, a component test too', () => {
  const { paths } = workflow.on.pull_request;
  for (const file of ['packages/money/src/a.test.ts', 'packages/client-core/src/a/b.test.tsx']) {
    assert.ok(
      paths.some((path) => matchesGlob(file, path)),
      file,
    );
  }
});
