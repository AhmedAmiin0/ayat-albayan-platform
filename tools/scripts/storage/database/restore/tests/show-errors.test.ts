// SHOW_ERRORS=1: the check with invented rows may print what the programs said. The rows of the
// academy never may, so every other run stays as silent as before.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { runRestore } from '../testing/run-restore.ts';
import type { RestoreRun } from '../testing/run-restore.types.ts';
import { assertRed, TELLTALE } from '../testing/telltale.ts';

const needs = (psql: string, env: Record<string, string>): RestoreRun =>
  runRestore('needs.sh', {
    files: { 'names.txt': 'google:refresh_token\n' },
    env: { NAMES: 'names.txt', ...env },
    programs: { psql },
  });
const SHOWN = { SHOW_ERRORS: '1', GITHUB_EVENT_NAME: 'pull_request' };
const linesOf = ({ log }: RestoreRun): string[] => log.trimEnd().split('\n');

test('a red step shows the words of the programs below its own sentence', () => {
  const run = needs(TELLTALE, SHOWN);
  assert.equal(run.status, 1);
  const [sentence = '', ...words] = linesOf(run);
  assert.match(sentence, /^::error::.*3 error lines/);
  assert.equal(words.length, 3);
  assert.match(words[1] ?? '', /DETAIL: {2}Key \(phone_e164\)/);
});

test('GitHub takes none of these words for a command', () => {
  const run = needs('echo "::add-mask::a" >&2; echo "  ::stop-commands::b" >&2; exit 1', SHOWN);
  const [, ...words] = linesOf(run);
  assert.deepEqual(words, ['| ::add-mask::a', '|   ::stop-commands::b']);
});

test('the database is asked for its whole sentence, and its SQLSTATE is still found', () => {
  const says = 'cat > /dev/null; echo "psql:a.sql:9: ERROR:  42P01: relation is gone" >&2; exit 3';
  const run = needs(says, SHOWN);
  assert.match(run.calls[0] ?? '', / -v VERBOSITY=verbose -v SHOW_CONTEXT=errors /);
  assert.match(linesOf(run)[0] ?? '', /SQLSTATE 42P01, 1 error lines/);
  assert.match(linesOf(run)[1] ?? '', /relation is gone/);
});

test('any other value, or none, keeps them out', () => {
  for (const SHOW_ERRORS of ['', '0', 'true', undefined]) {
    const run = needs(TELLTALE, SHOW_ERRORS === undefined ? {} : { SHOW_ERRORS });
    assertRed(run, /3 error lines kept out of the log/);
    assert.match(run.calls[0] ?? '', / -v VERBOSITY=sqlstate -v SHOW_CONTEXT=never /);
  }
});

test('set by mistake where the rows are real, it stops the step before a program is asked', () => {
  // The Sunday run starts by its clock or by hand; a person at his computer has no event.
  for (const GITHUB_EVENT_NAME of ['schedule', 'workflow_dispatch', 'push', '']) {
    const run = needs(TELLTALE, { SHOW_ERRORS: '1', GITHUB_EVENT_NAME });
    assertRed(run, /SHOW_ERRORS/);
    assert.deepEqual([run.calls, linesOf(run).length], [[], 1]);
  }
});

test('a step that ends well shows nothing more', () => {
  const run = needs('cat > /dev/null; echo "NOTICE: hidden" >&2', SHOWN);
  assert.equal(run.status, 0, run.log);
  assert.equal(linesOf(run).length, 1);
});
