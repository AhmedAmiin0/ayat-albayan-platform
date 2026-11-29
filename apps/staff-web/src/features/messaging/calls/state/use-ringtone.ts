import { ringWhile } from '@ab/client-core';
import { useEffect } from 'react';
import { startRingtone } from '@/features/messaging/calls/rtc/ringtone';

/** Plays the ringtone while `ringing` holds and stops it when that ends or on unmount. */
export function useRingtone(ringing: boolean): void {
  useEffect(() => ringWhile(ringing, startRingtone), [ringing]);
}
