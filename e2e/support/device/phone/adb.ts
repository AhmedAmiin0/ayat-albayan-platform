import { execFileSync } from 'node:child_process';
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { litShare, secureWindows } from './capture';
import type { CaptureResult, DeviceApp } from '../device.types';

// The emulator through adb (android-device.yml): screenshots of every step into SHOTS, the
// capture checks and the app's lifecycle. Localhost on the phone is the runner (adb reverse).

export const SHOTS = process.env.SHOTS ?? 'device-out';
export const PACKAGE: Readonly<Record<DeviceApp, string>> = {
  staff: 'com.ayatalbayan.admin',
  family: 'com.ayatalbayan.family',
};
const MB = 1024 * 1024;

const adb = (args: readonly string[]): Buffer =>
  execFileSync('adb', args, { maxBuffer: 64 * MB, timeout: 120_000 });

export const shell = (command: string): string => adb(['shell', command]).toString('utf8');

/** Keeps a file of evidence in SHOTS (the run's artifact). */
export const save = (name: string, bytes: Buffer | string): void => {
  mkdirSync(SHOTS, { recursive: true });
  writeFileSync(join(SHOTS, name), bytes);
};

/** A PNG of the screen as a person sees it, kept as the step's evidence. */
export function shot(name: string): void {
  save(`${name}.png`, adb(['exec-out', 'screencap', '-p']));
}

/** What `screencap` captures of the app right now, and the app's windows and their flags. */
export function captureCheck(app: DeviceApp, name: string): CaptureResult {
  const frame = adb(['exec-out', 'screencap']);
  save(`${name}.png`, adb(['exec-out', 'screencap', '-p']));
  const dump = shell('dumpsys window windows');
  save(`${name}.windows.txt`, dump);
  const result = { lit: litShare(frame), windows: secureWindows(dump, PACKAGE[app]) };
  save(`${name}.json`, JSON.stringify(result, null, 2));
  return result;
}

export const key = (code: string): void => void shell(`input keyevent ${code}`);

export const launch = (app: DeviceApp): void =>
  void shell(`monkey -p ${PACKAGE[app]} -c android.intent.category.LAUNCHER 1`);

/** Waits while the phone changes state by itself, with nothing on screen to wait for. */
export const settle = (seconds: number): void => void execFileSync('sleep', [String(seconds)]);

/** A link tapped in another app, handed to this one (the emulator has no verified app links). */
export const openLink = (app: DeviceApp, url: string): void =>
  void shell(`am start -a android.intent.action.VIEW -d '${url}' ${PACKAGE[app]}`);

export const stop = (app: DeviceApp): void => void shell(`am force-stop ${PACKAGE[app]}`);

export const running = (app: DeviceApp): boolean =>
  shell(`pidof ${PACKAGE[app]} || true`).trim().length > 0;

/** The runner's ports the phone reaches on its own localhost: API, Supabase, web, LiveKit. */
const PORTS = [3100, 54321, 5180, 5181, 7880, 7881] as const;

const REVERSE: Readonly<Record<'on' | 'off', () => void>> = {
  on: () => PORTS.forEach((p) => void adb(['reverse', `tcp:${p}`, `tcp:${p}`])),
  off: () => void adb(['reverse', '--remove-all']),
};

/** Offline or online: wifi and data, and the adb tunnel to the runner, which is no network. */
export function network(on: boolean): void {
  const state = on ? 'enable' : 'disable';
  shell(`svc wifi ${state}; svc data ${state}`);
  REVERSE[on ? 'on' : 'off']();
}

/** The app's crash log so far, kept beside the screenshots. */
export function saveLogs(name: string): void {
  save(`${name}.logcat.txt`, adb(['logcat', '-d', '-t', '4000']));
  save(`${name}.crash.txt`, adb(['logcat', '-d', '-b', 'crash']));
}

/** The screen's view tree (texts, labels, bounds) beside its screenshot, to read what was drawn. */
export function dumpUi(name: string): void {
  shell('uiautomator dump /sdcard/ui.xml > /dev/null 2>&1 || true');
  save(`${name}.ui.xml`, adb(['exec-out', 'cat', '/sdcard/ui.xml']));
}
