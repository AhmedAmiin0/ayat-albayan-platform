// put.sh: the settings that let one script speak to every store that speaks S3.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { theDump } from '../testing/a-copy.ts';
import { runScript } from '../testing/run-script.ts';
import type { ScriptRun } from '../testing/run-script.types.ts';
import { assertNothingLeaked, STORE_SET, STORE_URL } from '../testing/secrets.ts';

const put = (env: Record<string, string>, aws = 'exit 0'): ScriptRun =>
  runScript('put.sh', {
    env: { ...STORE_SET, ...env },
    files: theDump(),
    programs: { aws },
  });

/** What stands behind the flag in each call of aws, or in the one call if all agree. */
const given = (run: ScriptRun, flag: string): string => {
  const all = run.calls.map((call) => new RegExp(` ${flag} (\\S+)`).exec(call)?.[1] ?? 'missing');
  return [...new Set(all)].join(' ');
};

test('buckets as paths, no newer checksum headers, three tries', () => {
  const names =
    '"$(cat "$AWS_CONFIG_FILE" | tr "\\n" "|")" "$AWS_REQUEST_CHECKSUM_CALCULATION"' +
    ' "$AWS_RESPONSE_CHECKSUM_VALIDATION" "$AWS_MAX_ATTEMPTS"';
  const run = put({}, `printf '%s\\n' ${names} > "$RUNNER_TEMP/seen"`);
  assert.equal(run.status, 0, run.log);
  const [config, request, response, tries] = (run.temp.seen ?? '').split('\n');
  assert.equal(config, '[default]|s3 =|  addressing_style = path|');
  assert.deepEqual([request, response, tries], ['when_required', 'when_required', '3']);
});

test('the region: as given, else out of an address s3.<region>.…, else auto', () => {
  const rows: [string, string, string][] = [
    ['us-east-1', STORE_URL, 'us-east-1'],
    ['us-east-1', 'https://s3.eu-central-003.store.example.com', 'us-east-1'],
    ['', 'https://s3.eu-central-003.store.example.com', 'eu-central-003'],
    ['', 's3.eu-central-003.store.example.com', 'eu-central-003'],
    ['', 'https://s3.eu-central-1.example.com/', 'eu-central-1'],
    ['', STORE_URL, 'auto'],
    ['', 'https://s3.example.com', 'auto'],
    ['', 'https://files.s3.eu-central-1.example.com', 'auto'],
  ];
  for (const [region, url, expected] of rows)
    assert.equal(given(put({ STORE_REGION: region, STORE_URL: url }), '--region'), expected, url);
});

test('an address without https:// gets it; http:// stays as it was typed', () => {
  const rows = [
    ['s3.eu-central-003.store.example.com', 'https://s3.eu-central-003.store.example.com'],
    ['store.example.com:9000', 'https://store.example.com:9000'],
    ['http://store.example.com:9000', 'http://store.example.com:9000'],
    [STORE_URL, STORE_URL],
  ] as const;
  for (const [typed, expected] of rows)
    assert.equal(given(put({ STORE_URL: typed }), '--endpoint-url'), expected);
});

test('any other kind of address is red, names the setting and is not repeated', () => {
  for (const kind of ['s3://', 'ftp://', 'file:///', 'HTTPS://', '://', 'httpss://']) {
    const run = put({ STORE_URL: `${kind}account-id.store.example.com` });
    assert.equal(run.status, 1, kind);
    assert.match(
      run.log,
      /^::error::.*MinIO.*BACKUP_MINIO_URL.*https:\/\/.*docs\/backups\.md\)\n$/,
    );
    assert.deepEqual(run.calls, []);
    assertNothingLeaked(run.log);
  }
});

test('an address without its bucket or key is red and names the settings to add', () => {
  const rows: [string[], string][] = [
    [['STORE_URL'], 'BACKUP_MINIO_URL'],
    [['STORE_BUCKET'], 'BACKUP_MINIO_BUCKET'],
    [['AWS_ACCESS_KEY_ID'], 'BACKUP_MINIO_ACCESS_KEY'],
    [['AWS_SECRET_ACCESS_KEY'], 'BACKUP_MINIO_SECRET_KEY'],
    [['STORE_BUCKET', 'AWS_SECRET_ACCESS_KEY'], 'BACKUP_MINIO_BUCKET BACKUP_MINIO_SECRET_KEY'],
  ];
  for (const [empty, names] of rows) {
    const run = put(Object.fromEntries(empty.map((name) => [name, ''])));
    assert.equal(run.status, 1, run.log);
    assert.match(run.log, new RegExp(`^::error::.*MinIO.*missing: ${names} \\(docs.*\\)\\n$`));
    assert.deepEqual(run.calls, []);
    assertNothingLeaked(run.log);
  }
});
