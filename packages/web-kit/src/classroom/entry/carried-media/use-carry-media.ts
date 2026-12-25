import { useEffect, useRef } from 'react';
import {
  BOTH_ON,
  type MediaChoice,
  type RoomStatus,
} from '@ab/web-kit/classroom/room/components/room-types';
import { carryMedia, dropCarriedMedia } from './carried-media';
import type { CarryMediaInput } from './carried-media.types';

const LIVE: ReadonlySet<RoomStatus> = new Set<RoomStatus>(['connected', 'reconnecting']);

/**
 * A move joins again without asking the person, so it must never open a microphone or camera they
 * had closed. The last live state is kept: by the time a room says it moved, both are already off.
 */
export function useCarryMedia({ room, snap, media }: CarryMediaInput): void {
  const { status, micOn, camOn } = snap;
  const last = useRef<MediaChoice>(media ?? BOTH_ON);
  useEffect(() => {
    if (LIVE.has(status)) {
      last.current = { ...last.current, mic: micOn, cam: camOn };
      dropCarriedMedia();
    }
    if (status === 'moved') carryMedia(room, last.current);
  }, [room, status, micOn, camOn]);
}
