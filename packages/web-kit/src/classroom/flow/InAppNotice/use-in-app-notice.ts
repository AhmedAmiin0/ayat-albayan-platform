import { useId, useState } from 'react';
import { isInAppBrowser } from '@ab/web-kit/classroom/room/livekit/room-events';
import { chromeIntentUrl } from './chrome-intent';
import type { CopyState, InAppNoticeProps } from './InAppNotice.types';

export function useInAppNotice({ ua, href }: InAppNoticeProps) {
  const id = useId();
  const [closed, setClosed] = useState(false);
  const [copy, setCopy] = useState<CopyState>('idle');
  const chrome = chromeIntentUrl(ua, href);
  // An http page or an old WebView has no clipboard: the link is then shown to copy by hand.
  const copyLink = () =>
    void Promise.resolve()
      .then(() => navigator.clipboard.writeText(href))
      .then(
        () => setCopy('copied'),
        () => setCopy('failed'),
      );
  return {
    id,
    open: isInAppBrowser(ua) && !closed,
    copy,
    copyLink,
    openChrome: chrome === null ? null : () => window.location.assign(chrome),
    close: () => setClosed(true),
  };
}
