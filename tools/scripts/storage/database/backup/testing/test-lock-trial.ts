// A trial of the step «Get the lock of the restore test»: GitHub's answers about the job `restore`
// of this run, and what must hold when the copy is made without the second lock.
import assert from 'node:assert/strict';
import { runScript } from './run-script.ts';
import type { ScriptRun } from './run-script.types.ts';
import { assertNothingLeaked } from './secrets.ts';
import { aPublicKey } from './public-key.ts';

export const KEY = aPublicKey();
const RUN = { GITHUB_REPOSITORY: 'o/r', GITHUB_RUN_ID: '77', GITHUB_RUN_ATTEMPT: '2' };
export const ENV = { ...RUN, GH_TOKEN: 'token', LIMIT: '2' };
export const NAME = 'restore-key-77-2';
export const FILE = { name: NAME, expired: false, created_at: '2026-12-20T02:02:00Z' };
export const list = (...files: object[]): string => JSON.stringify({ artifacts: files });
export const LIST = list(
  { ...FILE, name: 'restore-key-77-1', created_at: '2026-12-20T01:02:00Z' },
  FILE,
);
const STARTED = '2026-12-20T02:01:00Z';
const HAND_OUT = 'Hand out the public half of the key';
export const job = (status: string, conclusion: string | null, upload = conclusion): string => {
  const steps = [{ name: HAND_OUT, conclusion: upload }];
  return JSON.stringify({
    jobs: [{ name: 'restore', status, conclusion, started_at: STARTED, steps }],
  });
};

// GitHub: the answers about the run 77, and the file as `gh run download` unpacks it.
export const GH = `case "$*" in
"api --method GET repos/o/r/actions/runs/77 "*) echo '{"run_started_at":"2026-12-20T02:00:00Z"}' ;;
*/runs/77/jobs\\ *) cat jobs.json ;;
*/runs/77/artifacts\\ *) cat list.json ;;
"run download 77 "*) for folder; do :; done; mkdir -p "$folder"; cp key.txt "$folder/recipient.txt" ;;
*) exit 9 ;;
esac`;
export const GOOD = {
  'jobs.json': job('in_progress', null, 'success'),
  'list.json': LIST,
  'key.txt': `${KEY}\n`,
};

export const lock = (
  files: Record<string, string> = {},
  programs: Record<string, string> = {},
): ScriptRun =>
  runScript('test-lock.sh', {
    env: ENV,
    files: { ...GOOD, ...files },
    programs: { gh: GH, age: 'cat > /dev/null', ...programs },
  });

/** One yellow line, green, and the copy is locked for the owner alone. */
export function assertWithout(run: ScriptRun, reason: RegExp): void {
  assert.equal(run.status, 0, run.log);
  assert.match(run.log, /^::warning::[^\n]*owner[^\n]*\(docs\/backups\.md\)\n$/);
  assert.match(run.log, reason);
  assert.deepEqual(run.outputs, {});
  assertNothingLeaked(run.log);
}
