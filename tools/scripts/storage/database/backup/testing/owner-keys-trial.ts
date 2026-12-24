// A trial of the step «Check the switch» with a file of the owner's keys.
import { runScript } from './run-script.ts';
import type { ScriptRun } from './run-script.types.ts';

/** `keys` is the text of the file that the script finds in the place of owner-keys.txt. */
export const withKeys = (keys: string, env: Readonly<Record<string, string>> = {}): ScriptRun =>
  runScript('switch.sh', {
    env: { OWNER_KEYS: 'keys.txt', ...env },
    files: { 'keys.txt': keys },
  });
