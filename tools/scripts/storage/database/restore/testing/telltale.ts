// Programs that fail and tell everything they know, as the real ones do: the address, and a row
// that stands in the message of an error. None of it may reach the log.
import assert from 'node:assert/strict';
import type { RestoreRun } from './run-restore.types.ts';

const PRIVATE = ['person.ref', 's3cret-pass', 'db.example.com', '+966500000901', 'طالب', 'hidden'];

const MESSAGE = [
  'connection to server at "db.example.com" failed: FATAL:  no such user person.ref s3cret-pass',
  'DETAIL:  Key (phone_e164)=(+966500000901) already exists, طالب',
  'CONTEXT:  COPY hidden_table, line 3',
];

/** The body of a stand-in that says so on both outputs and fails. */
export const TELLTALE = MESSAGE.map((line) => `echo '${line}'; echo '${line}' >&2`)
  .concat('exit 1')
  .join('\n');

export function assertNothingTold(run: RestoreRun): void {
  for (const word of PRIVATE)
    assert.ok(!run.log.includes(word), `the log carries ${word}:\n${run.log}`);
}

/** The script stopped, and its last words are one clear sentence of its own. */
export function assertRed(run: RestoreRun, sentence: RegExp): void {
  assert.equal(run.status, 1, run.log);
  const last = run.log.trimEnd().split('\n').at(-1) ?? '';
  assert.match(last, /^::error::.*\(docs\/backups\.md\)$/);
  assert.match(last, sentence);
  assertNothingTold(run);
}
