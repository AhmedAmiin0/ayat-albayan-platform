// check.sh with a stand-in for the database and for the rows part.
import type { CheckInput } from './run-check.types.ts';
import { runSet } from './run-set.ts';
import type { SetRun } from './run-set.types.ts';

const CHECK = '../../tools/scripts/storage/database-set/check.sh';

const POLICIES = ['inbox_staff_read', 'presence_watch', 'presence_track', 'hr_staff_read'];

/** What the database answers once one rule of the live messages is gone. */
export const policiesBut = (gone: string): string =>
  POLICIES.filter((name) => name !== gone).join('\n');

const GOOD_ANSWERS = {
  pg_policies: POLICIES.join('\n'),
  pg_publication_tables: 'channel_messages\nwa_calls',
  schema_migrations: '1\n2\n3',
  'auth.users': '1',
};

const byWord = (answers: Readonly<Record<string, string>>): string =>
  Object.entries(answers)
    .map(([word, answer]) => `*${word}*) printf '%s\\n' '${answer}' ;;`)
    .join('\n');

const PSQL = `echo "$PGUSER $*" >> "$TRIAL/calls"
[ -n "$PGPASSWORD" ] || exit 9
no() { [ "$OPEN" = "$1" ] && echo 1 || { echo "\${REFUSAL:-$2}" >&2; exit 2; }; }
hba='FATAL:  pg_hba.conf rejects connection for host'
[ "$PGPASSWORD" != postgres ] || { no 'the usual password' 'password authentication failed'; exit; }
case "$*" in *read_only*off*) ;; *insert*) echo 'ERROR:  25006' >&2; exit 2 ;; esac
case "$PGUSER $*" in
  "postgres "*superuser*) no 'postgres makes a superuser' 'ERROR:  42501' ;;
  set_counts*auth.users*) no 'set_counts reads the logins' 'ERROR:  42501' ;;
  set_dump*insert* | set_counts*insert*) no "$PGUSER writes" 'ERROR:  42501' ;;
  set_copy*IDENTIFY_SYSTEM*) [ "$SHUT" != set_copy ] || exit 2; echo 1 ;;
  set_copy*) no 'set_copy reads a table' "$hba" ;;
  supabase_* | authenticator*) no "$PGUSER" "$hba" ;;
  "$SHUT "*) exit 2 ;;
`;

export const runCheck = (word: string, input: CheckInput = {}): SetRun =>
  runSet(CHECK, {
    args: [word],
    env: {
      OPEN: input.open ?? '',
      SHUT: input.shut ?? '',
      REFUSAL: input.refusal ?? '',
      KNOWN_AFTER: input.rowsKnownAfter ?? '',
      MIGRATIONS_DIR: 'migrations',
    },
    files: { 'migrations/1_a.sql': '', 'migrations/2_b.sql': '', 'migrations/3_c.sql': '' },
    programs: {
      psql: `${PSQL}${byWord({ ...GOOD_ANSWERS, ...input.sql })}\n*) echo 1 ;;\nesac`,
      curl: `cat > /dev/null; grep -q -- "$KNOWN_AFTER" "$TRIAL/calls" && echo 200 || echo 404`,
    },
  });
