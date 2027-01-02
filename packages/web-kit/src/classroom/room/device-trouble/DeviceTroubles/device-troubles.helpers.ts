import { isInAppBrowser } from '@ab/web-kit/classroom/room/livekit/room-events';
import { isRefused, troubleLines } from '@ab/web-kit/classroom/room/device-trouble/trouble-words';
import type { DeviceTroublesProps } from './DeviceTroubles.types';

/** What the notice says in this browser; `outOfApp`: another one is the way on. */
export function troublesView(troubles: DeviceTroublesProps['troubles']) {
  const ua = navigator.userAgent;
  return {
    lines: troubleLines(troubles, ua),
    outOfApp: isRefused(troubles) && isInAppBrowser(ua),
  };
}
