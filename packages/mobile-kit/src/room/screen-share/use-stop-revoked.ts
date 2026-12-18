import { useEffect } from 'react';
import type { ScreenShareInput } from './screen-share.types';

/** A revoked share that LiveKit kept on is stopped by the phone itself, as the web room does. */
export function useStopRevokedShare({ client, snap }: Pick<ScreenShareInput, 'client' | 'snap'>) {
  const revoked = snap.shareOn && !snap.shareAllowed;
  useEffect(() => {
    if (revoked) void client.setScreenShare(false);
  }, [revoked, client]);
}
