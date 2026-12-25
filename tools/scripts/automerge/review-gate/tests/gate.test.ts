import assert from 'node:assert/strict';
import { test } from 'node:test';
import { missing } from '../gate/index.ts';
import {
  aCommand,
  aComment,
  aFailure,
  anAgent,
  aReview,
  workingTasks,
} from '../testing/gate.builder.ts';

const DIFF = aCommand('gh pr diff 7');
const DONE = anAgent('completed');
const BEFORE = '2026-12-25T01:59:59Z';

test('a review that read the diff, heard a reviewer and left its verdict misses nothing', () => {
  assert.deepEqual(missing(aReview()), []);
  const finding = aComment({ body: 'This drops the last row.' });
  assert.deepEqual(missing(aReview({ issues: [], pulls: [finding] })), []);
});

test('a run that ends while its reviewers still work reviewed nothing', () => {
  const log = [DIFF, anAgent('async_launched'), workingTasks(1), workingTasks(4)];
  assert.deepEqual(missing(aReview({ log, issues: [] })), [
    'no reviewer reported back',
    'reviewers were still working when the run ended',
    'it left no inline comment and no «## Code review» comment',
  ]);
});

test('reviewers that finished before the end do not count as working', () => {
  const log = [DIFF, workingTasks(2), DONE, workingTasks(0)];
  assert.deepEqual(missing(aReview({ log })), []);
});

test('«No issues found» without a reviewer is not a review', () => {
  assert.deepEqual(missing(aReview({ log: [DIFF] })), ['no reviewer reported back']);
});

test('the diff must have been read, by the run or by a reviewer', () => {
  assert.deepEqual(missing(aReview({ log: [aCommand('gh pr view 7'), DONE] })), [
    'nothing read the diff',
  ]);
  assert.deepEqual(missing(aReview({ log: [DIFF, aFailure(), DONE] })), ['nothing read the diff']);
});

test('a diff too large for gh pr diff may be read with git or file by file', () => {
  for (const other of ['git diff origin/develop...HEAD', 'gh api repos/o/r/pulls/7/files']) {
    const log = [DIFF, aFailure(), aCommand(other, 'c2'), DONE];
    assert.deepEqual(missing(aReview({ log })), [], other);
  }
});

test('only what the reviewer left in this run counts', () => {
  const notOurs = [aComment({ login: 'someone' }), aComment({ created_at: BEFORE })];
  for (const comment of notOurs) {
    const facts = aReview({ issues: [comment], pulls: [comment] });
    assert.deepEqual(missing(facts), ['it left no inline comment and no «## Code review» comment']);
  }
  const chatter = aReview({ issues: [aComment({ body: 'I will look at this.' })] });
  assert.equal(missing(chatter).length, 1);
});
