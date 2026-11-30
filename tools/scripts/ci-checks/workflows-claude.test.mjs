// Guard for the automatic Claude review. The repo is PUBLIC (docs/09).
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { parse } from 'yaml';

const path = '../../../.github/workflows/claude-code-review.yml';
const file = fileURLToPath(new URL(path, import.meta.url));
const w = parse(readFileSync(file, 'utf8'));

test('claude-code-review: PRs only, skips forks and drafts, writes only comments', () => {
  assert.deepEqual(Object.keys(w.on), ['pull_request']);
  const job = w.jobs['claude-review'];
  assert.match(job.if, /head\.repo\.full_name == github\.repository/);
  assert.match(job.if, /!github\.event\.pull_request\.draft/);
  assert.equal(job.environment, undefined);
  assert.match(job.if, /!startsWith\(github\.head_ref, 'chore\/comments-'\)/);
  assert.deepEqual(w.on.pull_request['paths-ignore'], ['docs/**', '**/*.md']);
  assert.deepEqual(job.permissions, {
    contents: 'read', 'pull-requests': 'write', issues: 'read', 'id-token': 'write',
  });
});

test('claude-code-review: a head the lane updated with the bot token skips the review, not fails it', () => {
  // claude-code-action refuses a bot actor (allowed_bots is empty); a skipped job is green.
  assert.match(w.jobs['claude-review'].if, /github\.actor != 'github-actions\[bot\]'/);
});
