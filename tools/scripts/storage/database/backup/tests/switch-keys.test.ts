// Step «Check the switch» reads the file of the owner's keys. age refuses the whole file for one
// bad line, and the log is public: a line is named by its number, never by its text.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { anAgeKey, anOwnerFile, NO_AGE } from '../testing/age.ts';
import { withKeys } from '../testing/owner-keys-trial.ts';
import { aPublicKey, OLD_KIND } from '../testing/public-key.ts';
import type { ScriptRun } from '../testing/run-script.types.ts';

const DB = { HAS_DB_URL: 'true' };
const KEY = aPublicKey();
const SECRET = `AGE-SECRET-KEY-PQ-1${'Q'.repeat(58)}`;
const PLACE = String.raw`of tools\/scripts\/storage\/database\/owner-keys\.txt`;

/** Red whatever else is set, one line for each of these numbers, and no word of the file. */
function assertBad(run: ScriptRun, sentence: string, numbers: readonly number[]): void {
  assert.equal(run.status, 1, run.log);
  assert.deepEqual(run.outputs, {});
  const lines = run.log.trimEnd().split('\n');
  assert.equal(lines.length, numbers.length, run.log);
  for (const [index, line] of lines.entries()) {
    const number = String(numbers[index]);
    const whole = `^::error::line ${number} ${PLACE} ${sentence}.*\\(docs\\/backups\\.md\\)$`;
    assert.match(line, new RegExp(whole));
  }
  assert.doesNotMatch(run.log, /hunter2|QQQ|qqq/i);
}

test('one key or more, with comments and empty lines between them: the copy is on', () => {
  const second = `# A second person\n\n${aPublicKey('p')}`;
  const texts = [KEY, `${KEY}\n`, `# Owner\n${KEY}\n${second}\n`, `# Owner\r\n${KEY}\r\n\r\n`];
  for (const text of texts) {
    const run = withKeys(text, DB);
    assert.equal(run.status, 0, run.log);
    assert.equal(run.outputs.on, 'true');
  }
});

test('a line that is no public key of the new kind is red, a copy required or not', () => {
  const odd = [
    OLD_KIND,
    `${KEY}q`,
    KEY.slice(0, -1),
    `x${KEY.slice(0, -1)}`,
    `${KEY.slice(0, -1)}b`,
    `${KEY.slice(0, -2)}é`,
    KEY.toUpperCase(),
    ` ${KEY}`,
    `${KEY} `,
    `${KEY} # mine`,
    `${KEY},${KEY}`,
    'ssh-ed25519 hunter2',
    ' ',
  ];
  for (const line of odd)
    for (const env of [{}, DB, { ...DB, BACKUP_REQUIRED: 'true' }])
      assertBad(withKeys(`# Owner\n${KEY}\n${line}\n`, env), 'is no public key', [3]);
});

test('a key that was broken into two lines, and a last line without an end, are found too', () => {
  const halves = `${KEY.slice(0, 900)}\n${KEY.slice(900)}`;
  assertBad(withKeys(halves, DB), 'is no public key', [1, 2]);
});

test('the secret half in the file: it says so, says it is burnt and asks for a new pair', () => {
  const says = 'is a SECRET key: remove it\\..*burnt.*new pair';
  const old = SECRET.replace('PQ-', '');
  const forms = [SECRET, old, SECRET.toLowerCase(), `# ${SECRET}`, ` ${SECRET}`];
  for (const line of forms)
    for (const env of [{}, { ...DB, BACKUP_REQUIRED: 'true' }])
      assertBad(withKeys(`${KEY}\n${line}\n`, env), says, [2]);
  const wholeFile = `# created: 2026-12-24T10:00:00Z\n# public key: ${KEY}\n${SECRET}\n`;
  assertBad(withKeys(wholeFile, DB), says, [3]);
});

test('the key that the real age makes is one', { skip: NO_AGE }, () => {
  const file = readFileSync(anOwnerFile(anAgeKey().recipient), 'utf8');
  assert.equal(withKeys(file, DB).outputs.on, 'true');
});
