// db-backup.yml «Copy to MinIO» (docs/backups.md): the encrypted dump also lands in the platform's
// own MinIO, under a put-only key. The step's script runs here with a fake aws CLI.
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import {
  chmodSync, existsSync, mkdirSync, mkdtempSync, readFileSync, writeFileSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { parse } from 'yaml';

const yml = fileURLToPath(new URL('../../../.github/workflows/db-backup.yml', import.meta.url));
const steps = parse(readFileSync(yml, 'utf8')).jobs.dump.steps;
const copyStep = steps.find((s) => s.name === 'Copy to MinIO');
const NAME = 'ayat-db-2026-12-18T0217Z.dump.age';
const KEYS = {
  MINIO_URL: 'https://files.example.com',
  AWS_ACCESS_KEY_ID: 'dbbackup-key',
  AWS_SECRET_ACCESS_KEY: 'top-s3cret-value',
};

/** Runs the copy step over a backup/ folder holding one dump and its checksum. */
function copy(env, aws) {
  const dir = mkdtempSync(join(tmpdir(), 'db-backup-minio-'));
  mkdirSync(join(dir, 'backup'));
  writeFileSync(join(dir, 'backup', NAME), 'age-encrypted:PGDMP');
  writeFileSync(join(dir, 'backup', `${NAME}.sha256`), `abc  ${NAME}\n`);
  writeFileSync(join(dir, 'aws'), `#!/bin/sh\necho "$@" >> "$RUNNER_TEMP/calls"\n${aws}\n`);
  chmodSync(join(dir, 'aws'), 0o755);
  const vars = { PATH: `${dir}:${process.env.PATH}`, RUNNER_TEMP: dir, ...env };
  const args = ['-eo', 'pipefail', '-c', copyStep.run];
  const callsFile = join(dir, 'calls');
  const calls = () => (existsSync(callsFile) ? readFileSync(callsFile, 'utf8') : '');
  try {
    return { ok: true, log: execFileSync('bash', args, { env: vars, cwd: dir }).toString(), calls };
  } catch (e) {
    return { ok: false, log: `${e.stdout ?? ''}${e.stderr ?? ''}`, calls };
  }
}

test('runs after the artifact is kept, only when the backup itself is on', () => {
  const upload = steps.findIndex((s) => String(s.uses).startsWith('actions/upload-artifact@'));
  assert.ok(steps.indexOf(copyStep) > upload);
  assert.match(String(copyStep.if), /steps\.switch\.outputs\.on == 'true'/);
  assert.match(copyStep.env.AWS_SECRET_ACCESS_KEY, /secrets\.BACKUP_MINIO_SECRET_KEY/);
});

test('no MinIO settings → a notice, green, and nothing sent', () => {
  for (const missing of ['MINIO_URL', 'AWS_ACCESS_KEY_ID', 'AWS_SECRET_ACCESS_KEY']) {
    const r = copy({ ...KEYS, [missing]: '' }, 'exit 0');
    assert.equal(r.ok, true, r.log);
    assert.match(r.log, /::notice::no MinIO copy/);
    assert.equal(r.calls(), '');
  }
});

test('puts the dump and its checksum under nightly/, path style, never logging the key', () => {
  const r = copy(KEYS, 'grep -q "addressing_style = path" "$AWS_CONFIG_FILE"');
  assert.equal(r.ok, true, r.log);
  const lines = r.calls().trim().split('\n');
  assert.equal(lines.length, 2);
  for (const file of [NAME, `${NAME}.sha256`]) {
    assert.ok(
      lines.includes(
        `s3 cp backup/${file} s3://db-backups/nightly/${file} --endpoint-url ${KEYS.MINIO_URL}`
          + ' --only-show-errors',
      ),
      r.calls(),
    );
  }
  assert.match(r.log, /copied 2 files to db-backups\/nightly\//);
  assert.ok(!r.log.includes('s3cret'), r.log);
});

test('a refused copy fails the night with the reason, never the key', () => {
  const refuse = 'echo "An error occurred (AccessDenied) when calling PutObject" >&2; exit 1';
  const r = copy(KEYS, refuse);
  assert.equal(r.ok, false);
  assert.match(r.log, /::error::copy of .* to MinIO failed: An error occurred \(AccessDenied\)/);
  assert.ok(!r.log.includes('s3cret'), r.log);
});
