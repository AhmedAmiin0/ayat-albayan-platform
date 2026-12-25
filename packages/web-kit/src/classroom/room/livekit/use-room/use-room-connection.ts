import { useEffect, useEffectEvent, useRef, useState } from 'react';
import { mediaErrorText } from '@ab/web-kit/classroom/room/livekit/errors';
import {
  BOTH_ON,
  EMPTY_SNAPSHOT,
  type MediaChoice,
  type RoomClient,
} from '@ab/web-kit/classroom/room/components/room-types';
import { unanswered, watchConnect } from './join-watchdog';
import { useJoinRun } from './use-join-run';
import type { ConnectionInput, RoomConnection, SeenSnapshot } from './use-room.types';

const idle = () => undefined;

/** One client per attempt, with the join's token (the API mints it for minutes or hours). */
export function useRoomConnection(input: ConnectionInput): RoomConnection {
  const { join, make, media, wire, side = 'staff' } = input;
  const chosen = media !== undefined;
  const { mic, cam, micId, camId } = media ?? BOTH_ON;
  const client = useRef<RoomClient | null>(null);
  const stopWatch = useRef<() => void>(idle);
  const [seen, setSeen] = useState<SeenSnapshot>({ attempt: 0, snap: EMPTY_SNAPSHOT });
  const [joined, setJoined] = useState<number | null>(null);
  const [notes, setNotes] = useState<string[]>([]);
  const { attempt, failure, reload, fail } = useJoinRun({ join, client, side });
  const open = useEffectEvent(() => make(join));
  const hookUp = useEffectEvent(wire);
  const failed = useEffectEvent(fail);

  useEffect(() => {
    const c = open();
    client.current = c;
    const off = c.subscribe((snap) => setSeen({ attempt, snap }));
    const unhook = hookUp(c);
    const choice: [] | [MediaChoice] = chosen ? [{ mic, cam, micId, camId }] : [];
    const stop = watchConnect({
      connect: () => c.connect(join.url, join.token, ...choice),
      whenOpen: (arm) => (c.whenOpen ? c.whenOpen(arm) : arm()),
      stalled: () => unanswered(c.snapshot()),
      onJoined: (fails) => {
        setJoined(attempt);
        setNotes(fails.map((f) => mediaErrorText(f.device, f.error)));
      },
      onFault: (fault) => failed(fault),
    });
    stopWatch.current = stop;
    return () => {
      stop();
      off();
      unhook();
      c.disconnect();
      client.current = null;
    };
  }, [join.url, join.token, chosen, mic, cam, micId, camId, attempt]);

  const leave = () => {
    stopWatch.current();
    client.current?.disconnect();
  };
  // livekit reports a refused or dropped client as ended: a new attempt starts from connecting.
  const snap = seen.attempt === attempt ? seen.snap : EMPTY_SNAPSHOT;
  const mediaTried = joined === attempt;
  return { client, snap, mediaTried, notes, setNotes, failure, reload, leave };
}
