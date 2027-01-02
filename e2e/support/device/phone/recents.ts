import type { DeviceApp } from '../device.types';
import { key, PACKAGE, save, settle, shell } from './adb';
import { keptActivity } from './kept-activity';

// The state most apps are in hours after their last use: Android ended the process in the
// background and keeps the task, with its activity record, among the recent apps. `am kill` ends
// a process as Android does; `am force-stop` also removes the task, which makes a fresh start.

const TRIES = 20;

export const processOf = (app: DeviceApp): string => shell(`pidof ${PACKAGE[app]} || true`).trim();

/** A process just left is not yet one Android would end, so the kill is asked for again. */
function endProcess(app: DeviceApp): void {
  for (let i = 0; i < TRIES && processOf(app) !== ''; i += 1) {
    shell(`am kill ${PACKAGE[app]}`);
    settle(2);
  }
}

/** Home, then the process ended; what Android then holds of the app, for the test to assert. */
export function closedByAndroid(app: DeviceApp): { process: string; kept: string | null } {
  key('KEYCODE_HOME');
  settle(4);
  shell('logcat -b events -c');
  endProcess(app);
  const dump = shell('dumpsys activity activities');
  save(`${app}-closed.activities.txt`, dump);
  return { process: processOf(app), kept: keptActivity(dump, PACKAGE[app]) };
}
