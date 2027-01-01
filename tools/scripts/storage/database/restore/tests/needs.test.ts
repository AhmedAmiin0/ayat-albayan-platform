// needs.sh: do the keys the restored rows count on stand in the copy of the Vault?
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { runRestore } from '../testing/run-restore.ts';
import type { RestoreRun } from '../testing/run-restore.types.ts';
import { assertRed, TELLTALE } from '../testing/telltale.ts';

const ID = 'a0b1c2d3-0000-4000-8000-00000000000f';
const NAMES = 'integration:WA_VERIFY_TOKEN\ngoogle:refresh_token\n';

/** psql that takes the names from its input and answers with `lines`. */
const answers = (...lines: string[]): string =>
  ['cat > "$TRIAL/got"', ...lines.map((line) => `echo '${line}'`)].join('\n');

const needs = (psql: string, names: string | null = NAMES): RestoreRun =>
  runRestore('needs.sh', {
    files: names === null ? {} : { 'names.txt': names },
    env: { NAMES: 'names.txt' },
    programs: { psql },
  });

test('nothing missing: green, and the names went in as data, not in a command', () => {
  const run = needs(answers());
  assert.equal(run.status, 0, run.log);
  assert.equal(run.file('got'), NAMES);
  assert.equal(run.calls.length, 1);
  assert.match(run.calls[0] ?? '', / -f \S+\/sql\/vault-need\.sql$/);
  assert.doesNotMatch(run.calls[0] ?? '', /WA_VERIFY_TOKEN/);
  assert.match(run.log, /every key that the restored rows need/);
});

test('a missing key is red with its name, and an id in the name is not told', () => {
  const run = needs(
    answers(
      `red|wa_number:${ID}:access_token or wa_meta_app:${ID}:access_token|enabled number`,
      'red|integration:WA_APP_SECRET|saved in the app, never cleared',
    ),
  );
  assertRed(run, /2 keys/);
  assert.match(
    run.log,
    /wa_number:<id>:access_token or wa_meta_app:<id>:access_token \(enabled number\)/,
  );
  assert.match(run.log, /integration:WA_APP_SECRET \(saved in the app, never cleared\)/);
  assert.ok(!run.log.includes(ID));
});

test('a key that may also live on the server is one line with the number, not a stop', () => {
  const run = needs(
    answers('warn|integration:LIVEKIT_API_KEY|setting', 'warn|integration:GIPHY|setting'),
  );
  assert.equal(run.status, 0, run.log);
  assert.match(run.log, /^::warning::2 keys/m);
  assert.doesNotMatch(run.log, /LIVEKIT|GIPHY/);
});

test('no list of names, or an empty one, is red before the database is asked', () => {
  for (const names of [null, '']) {
    const run = needs(answers(), names);
    assertRed(run, /names/);
    assert.deepEqual(run.calls, []);
  }
});

test('a database that fails, or an answer that is none, is red without its words', () => {
  assertRed(needs(TELLTALE), /cannot be asked.*3 error lines/);
  assertRed(needs(answers('hidden 12 s3cret-pass')), /1 lines/);
  assertRed(needs(`cat > /dev/null; echo 'red|a|b'; ${TELLTALE.replaceAll('\n', '; ')}`), /cannot/);
});
