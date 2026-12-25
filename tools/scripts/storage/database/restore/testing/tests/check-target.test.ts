// `check.sh target`: what must be true of the database that start.sh made, before the rows come.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { LOCAL_URL, runRestore } from '../run-restore.ts';
import type { RestoreRun } from '../run-restore.types.ts';

const NEWER = '20991231235959_invented_newer.sql';
const ASIDE = { [`work/aside/${NEWER}`]: '', 'work/copy.dump': 'PGDMP' };
const PROGRAMS = {
  psql: `case "$*" in
*auth.schema_migrations*) echo 20261116120000 ;;
*invented_reader*) echo 0 ;;
*/closed-defaults.sql" -f "*/sql/new-project.sql) echo closed, opened >> "$TRIAL/defaults" ;;
esac`,
  pg_restore: "echo 'GRANT SELECT ON TABLE public.lessons TO invented_reader;'",
  docker: "echo '127.0.0.1:54322->5432/tcp'",
};
const target = (programs = {}, files: Record<string, string> = ASIDE): RestoreRun =>
  runRestore('testing/check.sh', {
    args: ['target'],
    env: { TARGET_URL: LOCAL_URL },
    files,
    programs: { ...PROGRAMS, ...programs },
  });
const answers = (word: string, line: string): Record<string, string> => ({
  psql: `case "$*" in *${word}*) echo ${line}; exit 0 ;; esac\n${PROGRAMS.psql}`,
});

function assertWrong(run: RestoreRun, reason: RegExp): void {
  assert.equal(run.status, 1, run.log);
  assert.match(run.log, reason);
}

test('good: the newer file is set aside, the sign-in tables are new, nobody else gets in', () => {
  const run = target();
  assert.equal(run.status, 0, run.log);
  // The comparison that follows is red for each right that new-project.sql does not bring back.
  assert.equal(run.file('defaults'), 'closed, opened\n');
});

test('a newer migration that was not set aside is red', () => {
  assertWrong(target({}, { 'work/copy.dump': 'PGDMP' }), /not set aside/);
  assertWrong(target({}, { ...ASIDE, [`migrations/${NEWER}`]: '' }), /not set aside/);
});

test('sign-in tables of an older server are red', () => {
  assertWrong(target(answers('auth.schema_migrations', '20260831180000')), /AUTH_VERSION/);
});

test('a role made by hand proves nothing unless the copy has its rights and nobody has it', () => {
  assertWrong(target({ pg_restore: 'echo nothing' }), /no right of the role/);
  assertWrong(target(answers('invented_reader', '1')), /should not be here/);
});

test('a database that another computer can reach is red', () => {
  for (const ports of [
    '0.0.0.0:54322->5432/tcp',
    '127.0.0.1:54322->5432/tcp, [::]:54322->5432/tcp',
  ])
    assertWrong(target({ docker: `echo '${ports}'` }), /another computer/);
  assertWrong(target({ docker: '' }), /another computer/);
});
