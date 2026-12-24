// The rules of GitHub's expressions that the conditions of db-backup.yml lean on
// (docs.github.com, «Evaluate expressions in workflows and actions»).
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { condition, render, type Scope, type Value } from '../testing/workflow/index.ts';

const aScope = (paths: Record<string, Value> = {}, over: Partial<Scope> = {}): Scope => ({
  paths,
  failed: false,
  cancelled: false,
  ...over,
});

test('strings compare without case, a mixed pair as numbers; && || give an operand', () => {
  const rows: [string, string][] = [
    ["${{ steps.a.outputs.on == 'TRUE' }}", 'true'],
    ["${{ steps.a.outputs.none == '' }}", 'true'],
    ["${{ ('' || 'x') != '' }}", 'true'],
    ["${{ steps.a.outputs.none || 'unknown' }}", 'unknown'],
    ["${{ (steps.a.outputs.on == 'true') == 'true' }}", 'false'],
    ["size: ${{ steps.a.outputs.on && 'yes' }} MB", 'size: yes MB'],
  ];
  const scope = aScope({ 'steps.a.outputs.on': 'true' });
  for (const [text, expected] of rows) assert.equal(render(text, scope), expected, text);
});

test('contains() finds a part of a string, and nothing in an empty one', () => {
  const text = "${{ contains(needs.plan.outputs.stores, 'minio') }}";
  const at = (stores: string): string =>
    render(text, aScope({ 'needs.plan.outputs.stores': stores }));
  assert.deepEqual(['minio second', 'second', ''].map(at), ['true', 'false', 'false']);
});

test('a condition without a status function waits for success; !cancelled() does not', () => {
  const failed = aScope({ 'steps.a.outcome': 'success' }, { failed: true });
  assert.equal(condition("${{ steps.a.outcome == 'success' }}", failed), false);
  assert.equal(condition("${{ !cancelled() && steps.a.outcome == 'success' }}", failed), true);
  assert.equal(condition('${{ !cancelled() }}', aScope({}, { cancelled: true })), false);
  assert.equal(condition(undefined, failed), false);
  assert.equal(condition(undefined, aScope()), true);
  assert.equal(condition('always()', aScope({}, { failed: true, cancelled: true })), true);
});

test('what the reader does not know stops the test instead of passing as empty', () => {
  assert.throws(() => render("${{ startsWith(github.ref, 'x') }}", aScope()), /startsWith/);
  assert.throws(() => render("${{ steps.a.outcome = 'x' }}", aScope()));
  assert.throws(() => condition('${{ cancelled() }}\n', aScope()), /not understood/);
  assert.throws(() => render("${{ steps.a.outcome == 'x' 'y' }}", aScope()));
});
