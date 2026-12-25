// ci.yml: a draft skips the browser tests, and only a pull request that is a draft NOW does.
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { chmodSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { delimiter, join } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { parse } from 'yaml';

const file = fileURLToPath(new URL('../../../../.github/workflows/ci.yml', import.meta.url));
const { changes, e2e } = parse(readFileSync(file, 'utf8')).jobs;
const step = changes.steps.find((s) => s.id === 'draft');

/** Runs the step with a stand-in `curl` and returns what it hands on and which address it asked. */
function asked(curl) {
  const dir = mkdtempSync(join(tmpdir(), 'draft-'));
  const [output, url] = [join(dir, 'output'), join(dir, 'url')];
  writeFileSync(output, '');
  writeFileSync(join(dir, 'curl'), `#!/usr/bin/env bash\necho "\${@: -1}" > ${url}\n${curl}\n`);
  chmodSync(join(dir, 'curl'), 0o755);
  const env = {
    PATH: `${dir}${delimiter}${process.env.PATH}`,
    GITHUB_OUTPUT: output,
    GITHUB_API_URL: 'https://api.test',
    GITHUB_REPOSITORY: 'an/academy',
    GH_TOKEN: 'token',
    PR: '12',
  };
  // GitHub's own shell for a step that names none: `bash -e`, without pipefail.
  const { status } = spawnSync('bash', ['-e', '-c', step.run], { env });
  return { status, output: readFileSync(output, 'utf8'), url: readFileSync(url, 'utf8').trim() };
}

test('e2e goes by the answer of the pull request, not by the copy in the event', () => {
  assert.match(e2e.if, /&& needs\.changes\.outputs\.draft != 'true'/);
  assert.doesNotMatch(e2e.if, /github\.event\.pull_request\.draft/);
  assert.equal(changes.outputs.draft, '${{ steps.draft.outputs.draft }}');
  assert.equal(step.if, "github.event_name == 'pull_request'");
  assert.equal(step.env.PR, '${{ github.event.pull_request.number }}');
  assert.equal(changes.permissions['pull-requests'], 'read');
});

test('a draft is a draft, one marked ready since the push is not', () => {
  const url = 'https://api.test/repos/an/academy/pulls/12';
  assert.deepEqual(asked(`echo '{"draft":true}'`), { status: 0, output: 'draft=true\n', url });
  assert.deepEqual(asked(`echo '{"draft":false}'`), { status: 0, output: 'draft=false\n', url });
});

test('without an answer the browser tests run', () => {
  assert.doesNotMatch(asked('exit 22').output, /true/);
  assert.deepEqual(asked('echo "<html>"').output, 'draft=false\n');
  assert.equal(asked('exit 22').status, 0);
});
