// ci.yml: a draft skips the browser tests, and only a pull request that is a draft NOW does. How
// it asks: draft-action.test.mjs.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { parse } from 'yaml';

const file = fileURLToPath(new URL('../../../../.github/workflows/ci.yml', import.meta.url));
const { changes, e2e } = parse(readFileSync(file, 'utf8')).jobs;
const step = changes.steps.find((s) => s.id === 'draft');

test('e2e goes by the answer of the pull request, not by the copy in the event', () => {
  assert.match(e2e.if, /&& needs\.changes\.outputs\.draft != 'true'/);
  assert.doesNotMatch(e2e.if, /github\.event\.pull_request\.draft/);
  assert.equal(changes.outputs.draft, '${{ steps.draft.outputs.draft }}');
  assert.equal(step.uses, './.github/actions/draft');
  assert.equal(step.if, "github.event_name == 'pull_request'");
  assert.equal(changes.permissions['pull-requests'], 'read');
});
