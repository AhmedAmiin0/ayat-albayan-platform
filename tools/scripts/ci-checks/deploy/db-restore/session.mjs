// Runs documented steps as ONE bash session, so a variable or an option set by a step (`set -e`)
// holds for the next ones. A step that fails without `set -e` is noted and the session goes on, as
// it does for a person who pastes the commands one after the other.
import { spawnSync } from 'node:child_process';
import { mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const scriptOf = (steps, notes) =>
  [
    'unset TARGET_URL',
    `trap 'printf %s "\${TARGET_URL:-}" > ${notes}/target' EXIT`,
    ...steps.flatMap(({ title, code }) => [
      `printf '\\n== %s\\n' '${title}'; echo '${title}' > ${notes}/current`,
      code,
      `code=$?; [ $code = 0 ] || echo '${title}' >> ${notes}/failed`,
    ]),
  ].join('\n');

/** { failed: [title, …], targetUrl } of the session. */
export function runSteps(steps, { cwd, env = {}, stdio = 'inherit' }) {
  const notes = mkdtempSync(join(tmpdir(), 'restore-notes-'));
  const read = (name) => readFileSync(join(notes, name), 'utf8');
  for (const name of ['target', 'current', 'failed']) writeFileSync(join(notes, name), '');
  const { status } = spawnSync('bash', ['-c', scriptOf(steps, notes)], {
    cwd,
    env: { ...process.env, ...env },
    stdio,
  });
  // The last command of the script is the note after the last step: it only fails by not running.
  const ended = status === 0 ? '' : read('current');
  const failed = `${read('failed')}${ended}`.split('\n').filter(Boolean);
  return { failed, targetUrl: read('target') };
}
