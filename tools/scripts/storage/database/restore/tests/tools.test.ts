// tools.sh: the PostgreSQL programs of the right age and jq, on a runner; age has its own test.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { tools } from '../testing/tools/index.ts';

test('the programs of PostgreSQL 17 come from its own archive, with jq', () => {
  const run = tools({});
  assert.equal(run.status, 0, run.log);
  assert.match(run.file('source') ?? '', /^deb \[signed-by=\/\S+\.asc\] https:/);
  assert.match(run.file('source') ?? '', /:\/\/apt\.postgresql\.org\/\S+ noble-pgdg main\n$/);
  const asked = run.calls.filter((call) => call.startsWith('sudo')).join('\n');
  assert.match(
    asked,
    /curl .*--retry-all-errors -o \S+\.asc https:\/\/www\.postgresql\.org\/media\/keys\/ACCC4CF8\.asc/,
  );
  assert.match(asked, /apt-get -o Acquire::Retries=3 install -y -qq postgresql-client-17 jq$/m);
  assert.match(run.log, /pg_dump \(PostgreSQL\) 17\.11/);
});

test('the later steps of a job find them', () => {
  const run = tools({ GITHUB_ENV: 'env.txt' });
  const bin = `${run.folder}/bin`;
  assert.deepEqual((run.file('env.txt') ?? '').trim().split('\n'), [
    `PG_BIN=${bin}`,
    `PG_DUMP=${bin}/pg_dump`,
    `PSQL=${bin}/psql`,
  ]);
});

test('another version is one word, and an odd one installs nothing', () => {
  const run = tools({ PG_MAJOR: '18' });
  assert.ok(run.calls.some((call) => call.includes('postgresql-client-18 ')));
  const odd = tools({ PG_MAJOR: '17; rm -rf /' });
  assert.notEqual(odd.status, 0);
  assert.match(odd.log, /PG_MAJOR/);
  assert.deepEqual(odd.calls, []);
});

test('an archive that does not answer stops the job', () => {
  const run = tools({ GITHUB_ENV: 'env.txt' }, { sudo: 'case "$1" in curl) exit 22 ;; esac' });
  assert.notEqual(run.status, 0);
  assert.equal(run.file('env.txt'), undefined);
  assert.ok(run.calls.every((call) => !call.includes('install -y')));
});
