import type { DeviceCheckController } from '@ab/web-kit/classroom/entry/use-device-check';

/** One line per distinct problem: a refused mic and camera read as two, «none» as one. */
export const problemLines = (check: DeviceCheckController): string[] =>
  [...new Set([check.mic.problem, check.cam.problem])].filter((x) => x !== null);
