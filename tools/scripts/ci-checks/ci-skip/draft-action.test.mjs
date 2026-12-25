// .github/actions/draft: only a pull request that is a draft NOW skips the work of ci.yml,
// test-strength.yml and classroom-live.yml.
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { chmodSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { delimiter, join } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { parse } from 'yaml';

const root = new URL('../../../../', import.meta.url);
const github = (path) => readFileSync(fileURLToPath(new URL(`.github/${path}`, root)), 'utf8');
const [step] = parse(github('actions/draft/action.yml')).runs.steps;

/** Runs the step with a stand-in `curl`; the shell is the one GitHub uses for `shell: bash`. */
function asked(curl, pr = '12') {
  const dir = mkdtempSync(join(tmpdir(), 'draft-'));
  const output = join(dir, 'output');
  writeFileSync(output, '');
  writeFileSync(join(dir, 'curl'), `#!/usr/bin/env bash\n${curl}\n`);
  chmodSync(join(dir, 'curl'), 0o755);
  const env = {
    PATH: `${dir}${delimiter}${process.env.PATH}`,
    GITHUB_OUTPUT: output,
    GITHUB_API_URL: 'https://api.test',
    GITHUB_REPOSITORY: 'an/academy',
    GH_TOKEN: 'token',
    PR: pr,
  };
  const { status } = spawnSync('bash', ['-eo', 'pipefail', '-c', step.run], { env });
  return { status, output: readFileSync(output, 'utf8') };
}

test('a draft is a draft, one marked ready since the push is not', () => {
  assert.deepEqual(asked(`echo '{"draft":true}'`), { status: 0, output: 'draft=true\n' });
  assert.deepEqual(asked(`echo '{"draft":false}'`), { status: 0, output: 'draft=false\n' });
});

test('it asks the pull request of the run', () => {
  const right = `[ "\${@: -1}" = https://api.test/repos/an/academy/pulls/12 ] && echo '{"draft":true}'`;
  assert.deepEqual(asked(right), { status: 0, output: 'draft=true\n' });
});

test('without an answer, or without a pull request, the work runs', () => {
  assert.deepEqual(asked('exit 22'), { status: 0, output: 'draft=false\n' });
  assert.deepEqual(asked('echo "<html>"'), { status: 0, output: 'draft=false\n' });
  assert.deepEqual(asked(`echo '{"draft":true}'`, ''), { status: 0, output: 'draft=false\n' });
});

test('it does not wait long for an answer', () => {
  assert.match(step.run, /curl [^|]*--max-time 20 --retry 2/);
});

test('no workflow goes by the copy in the event', () => {
  for (const file of ['ci.yml', 'test-strength.yml', 'classroom-live.yml']) {
    const text = github(`workflows/${file}`);
    assert.doesNotMatch(text, /github\.event\.pull_request\.draft/, file);
    assert.match(text, /uses: \.\/\.github\/actions\/draft/, file);
  }
});

test('the live classroom starts no work for a draft', () => {
  const { live, bundle, perf } = parse(github('workflows/classroom-live.yml')).jobs;
  for (const job of [live, bundle]) {
    assert.equal(job.needs, 'draft');
    assert.match(job.if, /needs\.draft\.outputs\.draft != 'true'/);
  }
  assert.match(perf.if, /needs\.live\.result != 'skipped'/);
});

test('a pull request that is a draft is not looked at for changed logic', () => {
  const { steps } = parse(github('workflows/test-strength.yml')).jobs.changed;
  assert.equal(steps.find(({ id }) => id === 'look').if, "steps.ask.outputs.draft != 'true'");
});
