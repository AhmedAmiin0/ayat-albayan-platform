// The files that a person runs by hand after a loss: at the wrong address, the database the
// academy works with, each of them would do harm. All of them look for a worker first.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';

const codeOf = (name: string): string =>
  readFileSync(new URL(`../sql/${name}.sql`, import.meta.url), 'utf8')
    .replaceAll(/--.*$/gm, '')
    .replaceAll(/\s+/g, ' ');
const RUNS =
  "public.worker_lease where expires_at > clock_timestamp() and holder <> '00000000-0000-0000-0000-000000000000'";
const FIRST_CHANGE = /\b(?:create|insert|update|delete|alter|perform)\b/i;

test('a worker that runs stops the file before it changes anything, in one transaction', () => {
  for (const name of ['sending-off', 'vault-load']) {
    const code = codeOf(name);
    const at = code.indexOf(RUNS);
    assert.ok(at > code.indexOf('begin;'), `${name} does not ask for a worker`);
    assert.ok(at < code.search(FIRST_CHANGE), `${name} asks too late`);
    const [, sentence] = /^[^;]*then raise exception '([^']+)';/.exec(code.slice(at)) ?? [];
    const told = 'a worker runs on this database: stop it first, or this is the wrong address';
    assert.equal(sentence, told, name);
  }
});

test('sending-off.sql stays plain SQL, for the editor of the project', () => {
  assert.doesNotMatch(codeOf('sending-off'), /\\\w|:'/);
});
