// Steps «Copy to MinIO» and «Copy to the second company» with a stand-in for the aws program.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { test } from 'node:test';
import { NAME, theDump, theVault } from '../testing/a-copy.ts';
import { runScript } from '../testing/run-script.ts';
import type { ScriptRun } from '../testing/run-script.types.ts';
import { assertNothingLeaked, STORE_SET, STORE_URL, TELLTALE } from '../testing/secrets.ts';

const [DUMP, VAULT] = [`${NAME}.dump.age`, `${NAME}.vault.age`];
const BOTH = { ...theDump(), ...theVault() };

const put = (aws: string, env = {}, files: Record<string, string> = BOTH): ScriptRun =>
  runScript('put.sh', { env: { ...STORE_SET, ...env }, files, programs: { aws } });

const keys = (run: ScriptRun): string[] =>
  run.calls.map((call) => / --key (\S+) /.exec(call)?.[1] ?? 'no key');

test('one plain put for each file, with its own MD5: the dump first, then the locked vault', () => {
  const run = put('exit 0');
  assert.equal(run.status, 0, run.log);
  const paths = [`backup/${DUMP}`, `backup/${DUMP}.sha256`, `vault/${VAULT}`];
  const expected = [...paths, `vault/${VAULT}.sha256`].map((path) => {
    const md5 = createHash('md5')
      .update(BOTH[path] ?? '')
      .digest('base64');
    return (
      `aws s3api put-object --endpoint-url ${STORE_URL} --region us-east-1 --bucket db-backups` +
      ` --key nightly/${path.split('/')[1] ?? ''} --body ${path} --content-md5 ${md5}` +
      ' --cli-connect-timeout 20 --cli-read-timeout 60'
    );
  });
  assert.deepEqual(run.calls, expected);
  assert.equal(run.log, 'MinIO: 4 files copied to nightly/\n');
});

test('no store is ever asked what it holds: the key could not read it', () => {
  for (const aws of ['exit 0', 'exit 1', TELLTALE])
    for (const call of put(aws).calls) assert.match(call, /^aws s3api put-object /);
});

test('a night whose vault file failed still sends the dump', () => {
  const run = put('exit 0', {}, theDump());
  assert.equal(run.status, 0, run.log);
  assert.deepEqual(keys(run), [`nightly/${DUMP}`, `nightly/${DUMP}.sha256`]);
});

test('no dump to send is red, also with a vault file', () => {
  for (const files of [{}, theVault()]) {
    const run = put('exit 0', {}, files);
    assert.equal(run.status, 1, run.log);
    assert.match(run.log, /::error::.*MinIO.*no dump/);
    assert.deepEqual(run.calls, []);
  }
});

test('the bucket of the store that is asked for, and its name in every sentence', () => {
  const env = { STORE: 'the second company', STORE_BUCKET: 'other-bucket' };
  assert.match(put('exit 0', env).calls[0] ?? '', / --bucket other-bucket --key nightly\//);
  assert.match(put('exit 0', env).log, /^the second company: 4 files copied/);
  assert.match(put('exit 1', env).log, /::error::.*the second company/);
});

test('a file that fails stops this store: red, the rest is not tried', () => {
  const run = put('case "$*" in *sha256*) exit 1 ;; esac');
  assert.equal(run.status, 1);
  assert.equal(run.calls.length, 2);
  assert.match(run.log, new RegExp(`^::error::copy of ${DUMP}\\.sha256 to MinIO failed`));
});

test('the log gets the code of the refusal, never the words around it', () => {
  const refusal = (code: string): string =>
    `echo 'An error occurred (${code}) when calling the PutObject operation:` +
    ` ${STORE_URL} ${STORE_SET.AWS_SECRET_ACCESS_KEY}' >&2; exit 1`;
  for (const code of ['AccessDenied', 'NoSuchBucket', '403']) {
    const run = put(refusal(code));
    assert.equal(run.status, 1);
    assert.match(run.log, new RegExp(`^::error::copy of ${DUMP} to MinIO failed: ${code} \\(docs`));
    assertNothingLeaked(run.log);
  }
});

test('any other failure is «no answer», and its words stay out of the log', () => {
  for (const aws of [
    TELLTALE,
    'exit 1',
    `echo 'An error occurred (${STORE_URL}) when' >&2; exit 1`,
  ]) {
    const run = put(aws);
    assert.equal(run.status, 1);
    assert.match(run.log, /failed: no answer \(docs\/backups\.md\)\n$/);
    assertNothingLeaked(run.log);
  }
});

test('what aws says while it succeeds stays out of the log too', () => {
  const run = put(TELLTALE.replace('exit 1', 'exit 0'));
  assert.equal(run.calls.length, 4);
  assert.equal(run.status, 0);
  assertNothingLeaked(run.log);
});

test('a file whose MD5 cannot be made is not sent: red, without the words of openssl', () => {
  const programs = { aws: 'exit 0', openssl: TELLTALE };
  const run = runScript('put.sh', { env: STORE_SET, files: BOTH, programs });
  assert.equal(run.status, 1, run.log);
  assert.match(run.log, new RegExp(`^::error::copy of ${DUMP} to MinIO failed: .*MD5.*\\)\\n$`));
  assert.deepEqual(
    run.calls.filter((call) => call.startsWith('aws ')),
    [],
  );
  assertNothingLeaked(run.log);
});
