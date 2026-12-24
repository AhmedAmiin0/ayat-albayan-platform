// GitHub as facts.sh meets it: a stand-in for gh, and the answers it gives.
import { type BackupFacts, backupFactsSchema } from '../plan/index.ts';
import { runScript } from './run-script.ts';
import type { ScriptRun } from './run-script.types.ts';

// Answers from page-<n>.json and jobs-<run>.json through the caller's own filter, as gh does. The
// first $FAILS calls for $FAILING end badly after half an answer. A second path or a word that is
// not listed here is refused, as the real program refuses it.
export const GH = `
[ "$1" = api ] || exit 2
shift
while [ $# -gt 0 ]; do
  case "$1" in
    --paginate) every=page ;;
    --jq) filter="$2"; shift ;;
    --method | -f | -F) shift ;;
    repos/*/runs | repos/*/jobs) [ -z "$path" ] || exit 2; path="$1" ;;
    *) exit 2 ;;
  esac
  shift
done
case "$path" in
  */runs) asked=runs; pages="$(ls page-*.json)"; [ -n "$every" ] || pages=page-1.json ;;
  *) asked="\${path%/jobs}"; asked="jobs-\${asked##*/}"; pages="$asked.json" ;;
esac
echo try >> "$RUNNER_TEMP/$asked"
if [ "$asked" = "$FAILING" ] && [ "$(wc -l < "$RUNNER_TEMP/$asked")" -le "$FAILS" ]; then
  echo '{"message":'; exit 1
fi
cat $pages | jq -c "$filter"`;

/** A time as GitHub writes it. */
export const daysAgo = (days: number): string =>
  new Date(Date.now() - days * 86_400_000).toISOString().replace(/\.\d+Z$/, 'Z');

const YESTERDAY = daysAgo(1);
/** The repository that asks. */
const OURS = 'o/r';

export const run = (id: number, over: object = {}) => ({
  id,
  event: 'schedule',
  status: 'completed',
  created_at: YESTERDAY,
  run_started_at: YESTERDAY,
  head_repository: { full_name: OURS },
  display_title: 'typed by a person',
  actor: { login: 'person' },
  ...over,
});
export const pageOf = (...runs: object[]): string => JSON.stringify({ workflow_runs: runs });
export const page = (...ids: number[]): string => pageOf(...ids.map((id) => run(id)));
export const STEP = { name: 'Dump and encrypt', conclusion: null, completed_at: null };
export const jobs = (id: number, over: object = {}): string => {
  const job = { run_id: id, name: 'dump', started_at: '2026-12-20T08:09:10Z', head_branch: 'x' };
  return JSON.stringify({ jobs: [{ ...job, steps: [{ ...STEP, number: 4 }], ...over }] });
};

export const TWO = {
  'page-1.json': page(12, 11),
  'jobs-12.json': jobs(12),
  'jobs-11.json': jobs(11),
};

export const gather = (
  files: Record<string, string>,
  env: Record<string, string> = {},
  gh = GH,
): ScriptRun =>
  runScript('plan/facts.sh', {
    args: ['facts'],
    env: { REPO: OURS, GH_TOKEN: 'token', FAILING: '', FAILS: '0', ...env },
    programs: { gh, sleep: ':' },
    files,
  });
export const written = ({ files }: ScriptRun, name: string): unknown =>
  JSON.parse(files[`facts/${name}.json`] ?? 'null');
export const read = (out: ScriptRun): BackupFacts =>
  backupFactsSchema.parse({ runs: written(out, 'runs'), jobs: written(out, 'jobs') });
export const asksFor = ({ calls }: ScriptRun, path: string): string[] =>
  calls.filter((call) => call.includes(`${path} `));
