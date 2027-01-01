import { execFileSync } from 'node:child_process';
import { mkdirSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { SHOTS } from './adb';

// One Maestro flow of e2e/support/device/flows on the emulator. Its takeScreenshot steps write
// into SHOTS (the run's artifact); a failed flow leaves Maestro's own screenshot and hierarchy in
// SHOTS/maestro/<flow>.

const FLOWS = resolve(import.meta.dirname, '../flows');
const MAESTRO = process.env.MAESTRO_BIN ?? 'maestro';

/** Runs `flows/<name>.yaml` with the given -e values; throws with Maestro's output on a failure. */
export function runFlow(name: string, values: Readonly<Record<string, string>> = {}): void {
  const debug = join(SHOTS, 'maestro', name.replaceAll('/', '-'));
  mkdirSync(debug, { recursive: true });
  const env = Object.entries(values).flatMap(([k, v]) => ['-e', `${k}=${v}`]);
  const args = ['test', join(FLOWS, `${name}.yaml`), ...env, '--debug-output', debug];
  execFileSync(MAESTRO, args, { cwd: SHOTS, stdio: 'inherit', timeout: 600_000 });
}

/** Runs a flow and reports a failure instead of throwing: a broken screen never hides the rest. */
export function tryFlow(name: string, values: Readonly<Record<string, string>> = {}): boolean {
  try {
    runFlow(name, values);
    return true;
  } catch {
    return false;
  }
}
