import assert from 'node:assert/strict';
import { test } from 'node:test';
import { runSet } from '../testing/run-set.ts';

const SCRIPT = '../../tools/scripts/storage/database-set/api-ready.sh';

// An api that is up until it is told to stop, and what it answers with the settings it got. It is
// up only when it can be stopped: `started` comes last.
const NODE = `echo "rows=$SUPABASE_ROWS_URL key=$SUPABASE_SECRET_KEY old=$SUPABASE_URL,$SUPABASE_SERVICE_ROLE_KEY role=$APP_ROLE" >> "$TRIAL/calls"
echo 'a word of the api'
trap 'rm "$TRIAL/started"; echo stopped >> "$TRIAL/calls"; exit 0' TERM
echo "$SUPABASE_ROWS_URL $SUPABASE_SECRET_KEY" > "$TRIAL/started"
while :; do read -t 0.1 _ <> "$TRIAL/wait" || true; done`;
const CURL = `case "$*" in
  */health) [ -f "$TRIAL/started" ] && [ "$NEVER_UP" != yes ] && printf 200 || printf 000 ;;
  */ready) case "$(cat "$TRIAL/started")" in
    ' ') printf '%s' "$BOTH_GOOD" ;;
    *invented*) printf '%s' "$WRONG_KEY" ;;
    *) printf '%s' "$WRONG_ROWS" ;;
  esac ;;
esac`;

const GOOD = { BOTH_GOOD: '200', WRONG_ROWS: '503', WRONG_KEY: '503', NEVER_UP: '' };
const run = (env: Readonly<Record<string, string>> = {}) =>
  runSet(SCRIPT, {
    env: { ...GOOD, ...env },
    files: { wait: '' },
    // A true wait, a short one: the api starts beside the script.
    programs: {
      node: 'exec bash "$TRIAL/api"',
      api: NODE,
      curl: CURL,
      sleep: 'exec /bin/sleep 0.05',
    },
  });

test('green when the api is ready by the new settings of its file alone, and with neither of them wrong', () => {
  const { status, calls, log } = run();
  assert.equal(status, 0, log);
  assert.deepEqual(calls, [
    // Nothing but the file can give a row here: the older settings are wrong.
    'rows= key= old=http://10.254.54.11:8000,invented role=api',
    'stopped',
    'rows=http://10.254.54.11:8000 key= old=, role=api',
    'stopped',
    'rows= key=invented old=, role=api',
    'stopped',
  ]);
});

for (const [name, env, sentence] of [
  [
    'the file has no new settings, or they reach no row',
    { BOTH_GOOD: '503' },
    /new settings alone: \/ready/,
  ],
  ['a wrong address goes by unseen', { WRONG_ROWS: '200' }, /wrong SUPABASE_ROWS_URL: \/ready/],
  ['a wrong key goes by unseen', { WRONG_KEY: '200' }, /wrong SUPABASE_SECRET_KEY: \/ready/],
  ['the api never starts', { NEVER_UP: 'yes' }, /did not start/],
] as const)
  test(`red when ${name}, with the last words of the api, and nothing left running`, () => {
    const { status, log, calls } = run(env);
    assert.equal(status, 1);
    assert.match(log, sentence);
    assert.match(log, /a word of the api/);
    assert.equal(calls.at(-1), 'stopped');
  });
