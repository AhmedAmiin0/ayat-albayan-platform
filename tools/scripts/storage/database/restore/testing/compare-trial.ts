// What compare.sh meets outside: both sides as text, the answers of the database, and the two
// programs that read them, which only write down what they were given.
import { WHOLE } from './a-contents.ts';

export const PROGRAMS = {
  pg_restore: `case "$*" in
*--data-only*) echo "rows of the copy" ;;
*--schema-only*) echo "tables of the copy" ;;
*) exit 9 ;;
esac`,
  pg_dump: `echo "$PGTZ" > "$TRIAL/zone"
case "$*" in
*--data-only*) echo "rows of the target" ;;
*--schema-only*) echo "tables of the target" ;;
*) exit 9 ;;
esac`,
  psql: `case "$*" in
*/sql/links.sql) echo 'keys|1'; echo 'public.a.b|s|0' ;;
*/sql/outside.sql) echo 'bucket|reports|t' ;;
*"select rolname from pg_roles") echo anon ;;
*) exit 9 ;;
esac`,
  node: `for last; do :; done
case "$*" in
*dump-text/rows-cli.ts*) cat > "$last" ;;
*compare/cli.ts*) echo "$REPORT $MIGRATIONS_DIR" > "$TRIAL/told"
  echo '::notice::12 tables, 0 differences'; exit "$(cat "$TRIAL/verdict")" ;;
*) exit 9 ;;
esac`,
};

export const trial = (more: Record<string, string> = {}): Record<string, string> => ({
  'work/copy.dump': 'PGDMP',
  'work/contents.txt': WHOLE,
  verdict: '0',
  ...more,
});
