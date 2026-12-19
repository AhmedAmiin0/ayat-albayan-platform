import { useEffect, useEffectEvent, useRef, useState } from 'react';
import { mediaErrorText } from '@ab/web-kit/classroom/room/livekit/errors';
import { reportRoomEvent } from '@ab/web-kit/classroom/room/livekit/room-events';
import {
  BOTH_ON,
  EMPTY_SNAPSHOT,
  type MediaChoice,
  type RoomClient,
  type RoomSnapshot,
} from '@ab/web-kit/classroom/room/components/room-types';
import {
  AUTO_RETRIES,
  faultEvent,
  faultReason,
  faultText,
  watchConnect,
} from './join-watchdog';
import { usePageBack } from './use-page-back';
import type { ConnectionInput, JoinFault, PageBack, RoomConnection } from './use-room.types';

/**
 * One client per attempt, with the join's token (still valid: the API mints it for minutes or
 * hours). A failed first attempt is retried once at once on a new client; the next failure shows
 * the failed screen, retried once more when the page comes back.
 */
export function useRoomConnection({ join, make, media, wire }: ConnectionInput): RoomConnection {
  const chosen = media !== undefined;
  const { mic, cam, micId, camId } = media ?? BOTH_ON;
  const client = useRef<RoomClient | null>(null);
  const [snap, setSnap] = useState<RoomSnapshot>(EMPTY_SNAPSHOT);
  const [notes, setNotes] = useState<string[]>([]);
  const [failure, setFailure] = useState<string | null>(null);
  const [attempt, setAttempt] = useState(0);
  const hookUp = useEffectEvent(wire);
  const failed = useEffectEvent((fault: JoinFault) => {
    const reason = faultReason(fault);
    reportRoomEvent(join, faultEvent(fault), reason);
    if (attempt >= AUTO_RETRIES) {
      // A stalled client may still connect later: it must not play the room behind this screen.
      client.current?.disconnect();
      setFailure(faultText(join.url, fault));
      return;
    }
    reportRoomEvent(join, 'auto_retry', reason);
    setAttempt((n) => n + 1);
  });
  usePageBack(failure !== null && attempt <= AUTO_RETRIES, (why: PageBack) => {
    reportRoomEvent(join, 'auto_retry', why);
    setFailure(null);
    // Both events may fire before the page re-renders: still only one more attempt.
    setAttempt(AUTO_RETRIES + 1);
  });

  useEffect(() => {
    let live = true;
    const c = make();
    client.current = c;
    const off = c.subscribe(setSnap);
    const unhook = hookUp(c);
    const choice: [] | [MediaChoice] = chosen ? [{ mic, cam, micId, camId }] : [];
    const stop = watchConnect({
      connect: () => c.connect(join.url, join.token, ...choice),
      status: () => c.snapshot().status,
      onJoined: (fails) => live && setNotes(fails.map((f) => mediaErrorText(f.device, f.error))),
      onFault: (fault) => failed(fault),
    });
    return () => {
      live = false;
      stop();
      off();
      unhook();
      c.disconnect();
      client.current = null;
    };
  }, [join.url, join.token, make, chosen, mic, cam, micId, camId, attempt]);

  return { client, snap, notes, setNotes, failure };
}
