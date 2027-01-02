import { useId } from 'react';
import { isInAppBrowser } from '@ab/web-kit/classroom/room/livekit/room-events';
import { useCopyLink } from '@ab/web-kit/classroom/flow/use-copy-link';
import { chromeIntentUrl, handToChrome } from './chrome-intent';
import type { InAppNoticeProps } from './InAppNotice.types';

export function useInAppNotice({ ua, href, onLeave, closed, onClose }: InAppNoticeProps) {
  const id = useId();
  const { copied, copyLink } = useCopyLink(href);
  const chrome = chromeIntentUrl(ua, href);
  return {
    id,
    open: isInAppBrowser(ua) && !closed,
    copied,
    copyLink,
    openChrome: chrome === null ? null : () => handToChrome(chrome, onLeave),
    close: onClose,
  };
}
