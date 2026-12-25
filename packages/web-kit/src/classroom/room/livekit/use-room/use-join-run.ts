import { useState } from 'react';
import { reportRoomEvent } from '@ab/web-kit/classroom/room/livekit/room-events';
import { AUTO_RETRIES, faultEvent, faultReason, faultText, needsReload } from './join-watchdog';
import { usePageBack } from './use-page-back';
import type { JoinFault, JoinRun, JoinRunInput, PageBack } from './use-room.types';

const joining = (attempt: number) => ({ attempt, failure: null, reload: false });

/**
 * A failed first attempt is retried once at once; the next failure shows the failed screen,
 * retried once more when the page comes back.
 */
export function useJoinRun({ join, client, side }: JoinRunInput): JoinRun {
  const [run, setRun] = useState<Omit<JoinRun, 'fail'>>(joining(0));
  const fail = (fault: JoinFault) => {
    const reason = faultReason(fault);
    reportRoomEvent(join, faultEvent(fault), reason);
    if (run.attempt >= AUTO_RETRIES) {
      // A stalled client may still connect later: it must not play the room behind this screen.
      client.current?.disconnect();
      setRun({
        attempt: run.attempt,
        failure: faultText({ url: join.url, side }, fault),
        reload: needsReload(fault),
      });
      return;
    }
    reportRoomEvent(join, 'auto_retry', reason);
    setRun(joining(run.attempt + 1));
  };
  usePageBack(run.failure !== null && run.attempt <= AUTO_RETRIES, (why: PageBack) => {
    reportRoomEvent(join, 'auto_retry', why);
    // Both events may fire before the page re-renders: still only one more attempt.
    setRun(joining(AUTO_RETRIES + 1));
  });
  return { ...run, fail };
}
