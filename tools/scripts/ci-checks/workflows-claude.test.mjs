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

const steps = w.jobs['claude-review'].steps;
const at = (id) => steps.findIndex((s) => s.id === id);
const review = steps[at('review')];
const gate = steps.at(-1);

test('claude-code-review: reviewers run in the foreground, so the run waits for them', () => {
  // The action stops at the first result; with background reviewers that comes before any report.
  assert.equal(review?.env?.CLAUDE_CODE_DISABLE_BACKGROUND_TASKS, '1');
});

test('claude-code-review: every push is reviewed and ends with a comment', () => {
  const { prompt } = review.with;
  assert.match(prompt, /^\/code-review:code-review --comment \S*\$\{\{ github\.repository \}\}/);
  assert.match(prompt, /Do not stop for .*trivial.* or .*earlier comment/s);
  assert.match(prompt, /Always run the review agents/);
  assert.match(prompt, /gh pr diff/);
  // The gate knows a `gh pr comment` by this heading,
  // also one left when an inline comment is refused.
  assert.match(prompt, /Start every `gh pr comment` with\s+"## Code review"/);
});

test('claude-code-review: the last step fails a run that reviewed nothing', () => {
  assert.match(gate.run, /node tools\/scripts\/automerge\/review-gate\/cli\.ts "\$d"/);
  for (const kind of ['issues', 'pulls']) assert.ok(gate.run.includes(kind), kind);
  assert.equal(gate.if, undefined, 'it runs after every review that did not fail by itself');
  assert.equal(gate['continue-on-error'], undefined);
  assert.equal(review['continue-on-error'], undefined);
  assert.equal(gate.env.EXECUTION_FILE, '${{ steps.review.outputs.execution_file }}');
  assert.equal(gate.env.STARTED, '${{ steps.start.outputs.at }}');
  assert.equal(gate.env.REVIEWER, 'claude[bot]');
  assert.ok(at('start') >= 0 && at('start') < at('review'), 'the clock starts before the review');
});
