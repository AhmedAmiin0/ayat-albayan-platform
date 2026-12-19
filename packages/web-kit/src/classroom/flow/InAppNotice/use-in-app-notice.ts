import { useId, useState } from 'react';
import { t } from '@ab/web-kit/lib/i18n/i18n';
import { isInAppBrowser } from '@ab/web-kit/classroom/room/livekit/room-events';
import { chromeIntentUrl } from './chrome-intent';
import type { InAppNoticeProps } from './InAppNotice.types';

const COPIED = { note: t.classroom.inApp.copied, byHand: false };
const NOT_COPIED = { note: t.classroom.inApp.copyFailed, byHand: true };

export function useInAppNotice({ ua, href, onLeave, closed, onClose }: InAppNoticeProps) {
  const id = useId();
  const [copy, setCopy] = useState({ note: '', byHand: false });
  const chrome = chromeIntentUrl(ua, href);
  // An http page or an old WebView has no clipboard: the link is then shown to copy by hand.
  const copyLink = () =>
    void Promise.resolve()
      .then(() => navigator.clipboard.writeText(href))
      .then(
        () => setCopy(COPIED),
        () => setCopy(NOT_COPIED),
      );
  const openChrome = (intent: string) => {
    onLeave();
    window.location.assign(intent);
  };
  return {
    id,
    open: isInAppBrowser(ua) && !closed,
    ...copy,
    copyLink,
    openChrome: chrome === null ? null : () => openChrome(chrome),
    close: onClose,
  };
}
