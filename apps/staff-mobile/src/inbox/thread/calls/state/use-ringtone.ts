import { ringWhile } from '@ab/client-core';
import { useEffect } from 'react';
import { startRingtone } from '@/inbox/thread/calls/rtc/ringtone';

/** Rings while `ringing` holds; stops on false or unmount. */
export function useRingtone(ringing: boolean): void {
  useEffect(() => ringWhile(ringing, startRingtone), [ringing]);
}
