import { Platform } from 'react-native';
import { allGuards } from './capture-guard.all';
import { expoCaptureGuard } from './capture-guard.expo.adapter';
import { nativeCaptureGuard } from './capture-guard.native.adapter';
import { noCaptureGuard } from './capture-guard.none.adapter';
import type { CaptureGuard } from './capture-guard.port';

const isGuard = (guard: CaptureGuard | null): guard is CaptureGuard => guard !== null;

/** The window on screen (expo) and, where the build has it, the native default of every window. */
const androidGuard = (): CaptureGuard =>
  allGuards([nativeCaptureGuard(), expoCaptureGuard({ switcher: false })].filter(isGuard));

const GUARDS: Readonly<Partial<Record<typeof Platform.OS, CaptureGuard>>> = {
  android: androidGuard(),
  ios: expoCaptureGuard({ switcher: true }),
};

export const captureGuard = (os: typeof Platform.OS = Platform.OS): CaptureGuard =>
  GUARDS[os] ?? noCaptureGuard;
