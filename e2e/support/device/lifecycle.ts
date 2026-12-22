import { execFileSync } from 'node:child_process';
import { key, launch, network, shell, stop } from './adb';
import type { DeviceApp, Step } from './device.types';

// The app's life on the phone: a cold restart, background and back, an activity Android destroyed
// while the process lived (the «don't keep activities» switch), the recent apps screen, and the
// network going away and coming back (wifi, data and the adb tunnel to the runner).

const settle = (seconds: number): void => void execFileSync('sleep', [String(seconds)]);

const restart = (app: DeviceApp) => (): void => {
  stop(app);
  launch(app);
  settle(12);
};

const viaHome = (app: DeviceApp) => (): void => {
  key('KEYCODE_HOME');
  settle(3);
  launch(app);
  settle(8);
};

const keepNoActivities = (on: boolean) => (): void =>
  void shell(`settings put global always_finish_activities ${on ? 1 : 0}`);

const recents = (): void => {
  key('KEYCODE_APP_SWITCH');
  settle(3);
};

const online = (on: boolean) => (): void => {
  network(on);
  settle(10);
};

/** Steps that end with the app in front, each state followed by `check(<name>)`. */
export function lifecycle(app: DeviceApp, check: (name: string) => Step): Step[] {
  return [
    restart(app),
    check(`${app}-70-restarted`),
    viaHome(app),
    check(`${app}-71-back-from-home`),
    keepNoActivities(true),
    viaHome(app),
    check(`${app}-72-activity-recreated`),
    keepNoActivities(false),
    recents,
    check(`${app}-73-recent-apps`),
    viaHome(app),
    online(false),
    check(`${app}-74-offline`),
    online(true),
    check(`${app}-75-online-again`),
  ];
}
