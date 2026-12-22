import { execFileSync } from 'node:child_process';
import { key, launch, PACKAGE, shell } from './adb';
import type { DeviceApp, Step } from './device.types';

// The changes after which Android hands an app a rebuilt activity (font scale; «don't keep
// activities» on the way back from home) or a new configuration (the app's own locale). Each one
// is followed by check(<name>) and undone afterwards, so the phone ends as it started.

const settle = (seconds: number): void => void execFileSync('sleep', [String(seconds)]);

export const fontScale = (scale: string) => (): void => {
  shell(`settings put system font_scale ${scale}`);
  settle(8);
};

const appLocale = (app: DeviceApp, tag: string) => (): void => {
  shell(`cmd locale set-app-locales ${PACKAGE[app]} --locales ${tag}`);
  settle(8);
};

const finishedOnHome = (app: DeviceApp) => (): void => {
  shell('settings put global always_finish_activities 1');
  key('KEYCODE_HOME');
  settle(3);
  launch(app);
  settle(10);
};

const keepActivities = (): void => void shell('settings put global always_finish_activities 0');

/** Font scale 1.3, the app in English, and an activity finished behind home, each checked. */
export function rebuilds(app: DeviceApp, check: (name: string) => Step, tag: string): Step[] {
  return [
    fontScale('1.3'),
    check(`${tag}-font-scale`),
    fontScale('1.0'),
    appLocale(app, 'en-US'),
    check(`${tag}-locale`),
    appLocale(app, 'ar'),
    finishedOnHome(app),
    check(`${tag}-activity-finished`),
    keepActivities,
  ];
}
