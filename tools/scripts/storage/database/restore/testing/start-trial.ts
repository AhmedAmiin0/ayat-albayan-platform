// What start.sh meets outside: the copy, the program that plans, the tool that starts a database.
import { aDataText } from './data-text.builder.ts';

/** Two migrations the copy knows and one that came after the night of the copy. */
export const OLDEST = '20261001000100_first.sql';
export const KNOWN = [OLDEST, '20261218000300_second.sql'];
export const NEWER = '20261222000100_newer.sql';
const MIGRATIONS = Object.fromEntries(
  [...KNOWN, NEWER].map((name) => [`migrations/${name}`, `-- ${name}`]),
);

const versions = (table: string, columns: string, rows: readonly string[]): string =>
  aDataText()
    .table(
      table,
      columns,
      rows.map((version) => [version]),
    )
    .build();

const FILES: Readonly<Record<string, string>> = {
  ...MIGRATIONS,
  'work/copy.dump': 'PGDMP',
  'applied.sql': versions('supabase_migrations.schema_migrations', 'version', ['20261001000100']),
  'auth.sql': versions('auth.schema_migrations', 'version', ['20261113120000', '20261116120000']),
  'local.txt': '20261113120000\n20261116120000\n20261201000000\n',
};

export const PROGRAMS = {
  pg_restore: `case "$*" in
*" supabase_migrations "*) cat "$TRIAL/applied.sql" ;;
*" auth "*) cat "$TRIAL/auth.sql" ;;
*) exit 9 ;;
esac`,
  // Its migrations are the files that are left, unless a trial says what ran before.
  psql: `case "$*" in
*supabase_migrations*) cat "$TRIAL/ran.txt" 2> /dev/null || ls "$MIGRATIONS_DIR" | cut -d_ -f1 ;;
*auth.schema_migrations*) cat "$TRIAL/local.txt" ;;
*) exit 9 ;;
esac`,
  node: `for folder; do :; done
cat "$TRIAL/aside.sent" > "$folder/aside.txt"; pwd > "$TRIAL/planned.in"`,
  // The network is made only once; whoever asks who can reach the database gets one address.
  docker: `case "$1 $2" in
"network inspect") [ -e "$TRIAL/network" ] ;;
"network create") touch "$TRIAL/network" ;;
"ps --filter") echo '127.0.0.1:54322->5432/tcp' ;;
*) exit 9 ;;
esac`,
  // The state it is started in counts: which files stand there, which sign-in version is asked for.
  pnpm: `case "$*" in
*" db start --network-id db-restore") ls "$MIGRATIONS_DIR" > "$TRIAL/seen"; cp "$TRIAL/.temp/gotrue-version" "$TRIAL/pin"
  echo "$SUPABASE_INTERNAL_IMAGE_REGISTRY $(umask) \${PGTZ-none}" > "$TRIAL/state"
  echo "\${SUPABASE_TELEMETRY_DISABLED-}" > "$TRIAL/quiet" ;;
esac`,
};

export const trial = (
  aside: readonly string[],
  more: Record<string, string> = {},
): Record<string, string> => ({
  ...FILES,
  'aside.sent': aside.map((name) => `${name}\n`).join(''),
  ...more,
});
