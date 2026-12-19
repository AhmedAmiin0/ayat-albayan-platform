import { useState } from 'react';
import { reportRoomEvent } from '@ab/web-kit/classroom/room/livekit/room-events';
import { AUTO_RETRIES, faultEvent, faultReason, faultText } from './join-watchdog';
import { usePageBack } from './use-page-back';
import type { JoinFault, JoinRun, JoinRunInput, PageBack } from './use-room.types';

/**
 * A failed first attempt is retried once at once; the next failure shows the failed screen,
 * retried once more when the page comes back.
 */
export function useJoinRun({ join, client }: JoinRunInput): JoinRun {
  const [run, setRun] = useState<Omit<JoinRun, 'fail'>>({ attempt: 0, failure: null });
  const fail = (fault: JoinFault) => {
    const reason = faultReason(fault);
    reportRoomEvent(join, faultEvent(fault), reason);
    if (run.attempt >= AUTO_RETRIES) {
      // A stalled client may still connect later: it must not play the room behind this screen.
      client.current?.disconnect();
      setRun({ attempt: run.attempt, failure: faultText(join.url, fault) });
      return;
    }
    reportRoomEvent(join, 'auto_retry', reason);
    setRun({ attempt: run.attempt + 1, failure: null });
  };
  usePageBack(run.failure !== null && run.attempt <= AUTO_RETRIES, (why: PageBack) => {
    reportRoomEvent(join, 'auto_retry', why);
    // Both events may fire before the page re-renders: still only one more attempt.
    setRun({ attempt: AUTO_RETRIES + 1, failure: null });
  });
  return { ...run, fail };
}
