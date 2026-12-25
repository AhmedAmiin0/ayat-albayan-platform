import { useState } from 'react';
import type { MediaChoice } from '@ab/web-kit/classroom/room/components/room-types';
import { carriedMediaOf } from './carried-media';
import { readSavedChoice, saveChoice, type JoinPick } from './saved-choice';

export interface RoomEntry {
  /** null while the pre-join check is still on screen; undefined: the client's default. */
  media: MediaChoice | null | undefined;
  /** Remembered unless a device had a problem, so the next join goes straight in. */
  choose: (pick: JoinPick) => void;
}

const chosenAtTheDoor = (deviceCheck: boolean): RoomEntry['media'] =>
  deviceCheck ? readSavedChoice() : undefined;

/**
 * Whether the room opens on the device check first (the family, the first time on this browser:
 * like the app, a saved choice goes straight in) or connects at once (staff: both on). A join that
 * follows a room to another engine goes straight in with what the person had on there.
 */
export function useRoomEntry(room: string, deviceCheck: boolean): RoomEntry {
  const [media, setMedia] = useState(() => carriedMediaOf(room) ?? chosenAtTheDoor(deviceCheck));
  return {
    media,
    choose: ({ media: next, remember }) => {
      if (remember) saveChoice(next);
      setMedia(next);
    },
  };
}
