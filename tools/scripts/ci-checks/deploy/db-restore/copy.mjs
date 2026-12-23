// Takes an encrypted copy of a database with the nightly workflow's own step (db-backup.yml).
import { execFileSync } from 'node:child_process';
import { chmodSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parse } from 'yaml';

const WORKFLOW = new URL('../../../../../.github/workflows/db-backup.yml', import.meta.url);
const STEP = 'Dump and encrypt';

// The dump options before rights and the migration list were copied. Frozen here: such copies are
// kept for 90 days, and docs/backups.md «An older copy» must keep restoring them.
const OLDER_OPTIONS = '--format=custom --no-owner --no-privileges --schema=public --schema=auth';

const dumpScript = () => {
  const { jobs } = parse(readFileSync(fileURLToPath(WORKFLOW), 'utf8'));
  return jobs.dump.steps.find((step) => step.name === STEP).run;
};

/** A pg_dump that keeps only the database address (its first argument) and dumps as it used to. */
function olderDump(dir) {
  const path = join(dir, 'older-pg-dump');
  writeFileSync(path, `#!/bin/sh\nexec pg_dump "$1" ${OLDER_OPTIONS}\n`);
  chmodSync(path, 0o755);
  return path;
}

/** Writes `<dir>/backup/ayat-db-<time>.dump.age` and its `.sha256`. */
export function takeCopy({ dir, older, url, recipient, env = {}, stdio = 'inherit' }) {
  mkdirSync(dir, { recursive: true });
  const vars = {
    DB_URL: url,
    AGE_RECIPIENT: recipient,
    PG_DUMP: older ? olderDump(dir) : 'pg_dump',
    RUNNER_TEMP: dir,
  };
  try {
    execFileSync('bash', ['-eo', 'pipefail', '-c', dumpScript()], {
      cwd: dir,
      env: { ...process.env, ...env, ...vars },
      stdio,
    });
  } catch (cause) {
    throw new Error(`db-backup.yml «${STEP}» failed`, { cause });
  }
}
