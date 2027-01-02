import { chromeIntentUrl } from '@ab/web-kit/classroom/flow/InAppNotice';
import { isInAppBrowser } from '@ab/web-kit/classroom/room/livekit/room-events';
import {
  troubleLines,
  troubleSteps,
} from '@ab/web-kit/classroom/room/device-trouble/trouble-words';
import type { DeviceTroublesProps } from './DeviceTroubles.types';

/** What the notice says in this browser; `chrome`: the address that opens the page in Chrome. */
export function troublesView(troubles: DeviceTroublesProps['troubles']) {
  const ua = navigator.userAgent;
  const steps = troubleSteps(troubles, ua);
  const handOver = steps !== null && isInAppBrowser(ua);
  return {
    lines: troubleLines(troubles),
    steps,
    chrome: handOver ? chromeIntentUrl(ua, window.location.href) : null,
  };
}
