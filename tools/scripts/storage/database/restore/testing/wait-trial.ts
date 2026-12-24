// GitHub as wait.sh meets it: the run 77, whose job `dump` uploads the file that is waited for.
import { runRestore } from './run-restore.ts';
import type { RestoreRun } from './run-restore.types.ts';

interface Artifact {
  name: string;
  created_at: string;
  expired?: boolean;
}
interface Job {
  status: string;
  conclusion?: string | null;
  /** How the step that uploads the file ended; without it GitHub tells no steps. */
  made?: string | null;
  started_at?: string | null;
}

/** When this attempt of the run began, and when its job `dump` did. */
export const SINCE = '2026-12-20T02:00:00Z';
export const STARTED = '2026-12-20T02:01:00Z';
/** What every wait gets; without SINCE the script asks GitHub for it. */
export const ASKING = {
  REPO: 'owner/name',
  RUN_ID: '77',
  NAME: 'restore-copy-77',
  JOB: 'dump',
  STEP: 'Keep the copy',
  LIMIT: '4',
  PAUSE: '0.05',
};
// bash counts the seconds of the clock, so the first of them can be over after a moment.
export const SHORT = { LIMIT: '2' };
export const NEW: Artifact = { name: 'restore-copy-77', created_at: '2026-12-20T02:09:00Z' };
export const OLD: Artifact = { ...NEW, created_at: '2026-12-20T02:00:59Z' };
export const MINE: Artifact = { name: 'restore-key-77', created_at: '2026-12-20T02:01:00Z' };

/** The job runs on after its upload; it has not uploaded yet; it ended green, and how that step. */
export const MADE: Job = { status: 'in_progress', made: 'success' };
export const BUSY: Job = { status: 'in_progress', made: null };
export const DONE: Job = { status: 'completed', conclusion: 'success', made: 'success' };
export const LEFT_OUT: Job = { ...DONE, made: 'skipped' };

export const artifacts = (...found: Artifact[]): string =>
  JSON.stringify({ artifacts: found.map((one) => ({ expired: false, ...one })) });
const steps = (conclusion: string | null): object[] => [
  { name: 'Keep it warm', status: 'completed', conclusion: 'success' },
  { name: ASKING.STEP, status: conclusion === null ? 'queued' : 'completed', conclusion },
];
export const jobs = ({ made, ...job }: Job): string =>
  JSON.stringify({
    jobs: [
      { name: 'dump', conclusion: null, started_at: STARTED, ...job, steps: steps(made ?? null) },
      { name: 'restore', started_at: SINCE, ...DONE, steps: steps('success') },
    ],
  });
export const theRun = (run_started_at: string): string =>
  JSON.stringify({ id: 77, run_started_at });

// GitHub's answers: <kind>-<n>.json is its n-th answer of that kind, <kind>-last.json stays. An
// empty file is a call that fails. Without a time limit around it a call could hang for ever.
const GH = `[ -e "$TRIAL/limited" ] || exit 8
say() { echo x >> "$TRIAL/$1.asked"; n=$(wc -l < "$TRIAL/$1.asked")
  [ -e "$TRIAL/$1-$n.json" ] || n=last; [ -s "$TRIAL/$1-$n.json" ] && cat "$TRIAL/$1-$n.json"; }
case "$*" in
*/runs/77/jobs*) say jobs ;;
*/runs/77/artifacts*) say list ;;
*/runs/77\\ *) say run ;;
*) exit 9 ;;
esac`;
const TIMEOUT = `[ "$1 $2 $3" = "30 gh api" ] || exit 7
shift; touch "$TRIAL/limited"; "$@"; code=$?; rm "$TRIAL/limited"; exit "$code"`;

type Texts = Readonly<Record<string, string>>;

/** wait.sh with these answers of GitHub, and only the values that `env` gives. */
export const waitAsking = (files: Texts, env: Texts = {}): RestoreRun =>
  runRestore('wait.sh', {
    files,
    env: { ...ASKING, ...env },
    programs: { gh: GH, timeout: TIMEOUT },
  });

export const wait = (files: Texts, env: Texts = {}): RestoreRun =>
  waitAsking(files, { SINCE, ...env });

/** The usual answers: what the job tells every time, and the files that are listed every time. */
export const told = (job: Job, ...files: Artifact[]): Texts => ({
  'jobs-last.json': jobs(job),
  'list-last.json': artifacts(...files),
});
