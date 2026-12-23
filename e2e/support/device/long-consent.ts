import { PACKAGE, shell } from './adb';
import type { DeviceApp, Step } from './device.types';

// LiveKit gives up on a connection after 15 s without a ping's answer, and the app sends none while
// Android's permission box covers it: longer than that on the box, then as long again in the share.
const READING_S = 25;
const SHARING_S = 20;

/** Shares the screen after a long read of Android's box, and stays connected. */
export function longConsent(app: DeviceApp): Step[] {
  const values = { APP: PACKAGE[app], WHO: app };
  return [
    ['share/ask', values],
    () => void shell(`sleep ${READING_S}`),
    ['share/accept', values],
    () => void shell(`sleep ${SHARING_S}`),
    ['share/end', values],
  ];
}
