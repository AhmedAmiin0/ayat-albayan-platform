import assert from 'node:assert/strict';
import { globSync, readFileSync } from 'node:fs';
import { dirname } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { parse } from 'yaml';
import { z } from 'zod';

const root = fileURLToPath(new URL('../../../../../../../', import.meta.url));
const matrix = z.object({ workspace: z.string().array() });
const night = z.object({ strategy: z.object({ matrix }) });
const workflow = z
  .object({ jobs: z.object({ all: night }) })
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
