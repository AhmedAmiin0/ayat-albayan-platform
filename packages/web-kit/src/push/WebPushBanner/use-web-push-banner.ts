import { useState } from 'react';
import { useWebPush } from '@ab/web-kit/push/use-web-push';
import type { WebPushBannerView } from './WebPushBanner.types';

export function useWebPushBanner(): WebPushBannerView {
  const push = useWebPush();
  const [later, setLater] = useState(false);
  const [tapped, setTapped] = useState(false);
  // useWebPush reads a failed key request as 'off' + failed (no notifications.push, offline):
  // before any tap that is no offer, only a button that would fail again.
  const keyFailed = push.failed && !tapped;
  return {
    shown: push.view === 'off' && !keyFailed && !later,
    offer: {
      busy: push.busy,
      failed: push.failed,
      onEnable: () => {
        setTapped(true);
        push.enable();
      },
      onLater: () => setLater(true),
    },
  };
}
