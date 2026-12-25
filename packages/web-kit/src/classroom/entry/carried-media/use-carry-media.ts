import { useEffect, useRef } from 'react';
import {
  BOTH_ON,
  type MediaChoice,
  type RoomStatus,
} from '@ab/web-kit/classroom/room/components/room-types';
import { carryMedia, dropCarriedMedia } from './carried-media';
import type { CarryMediaInput, DeviceSeen } from './carried-media.types';

const LIVE: ReadonlySet<RoomStatus> = new Set<RoomStatus>(['connected', 'reconnecting']);

/** The room is live before its devices open, so one that never was on yet is not turned off. */
const isWanted = ({ isOn, wasOn, asked, tried }: DeviceSeen): boolean =>
  isOn || (asked && !wasOn && !tried);

/**
 * A move joins again without asking the person, so it must never open a microphone or camera they
 * had closed. The last live state is kept: by the time a room says it moved, both are already off.
 */
export function useCarryMedia({ room, snap, media, pressed, ...start }: CarryMediaInput): void {
  const { status, micOn, camOn } = snap;
  const { mediaTried: tried } = start;
  const last = useRef<MediaChoice>(media ?? BOTH_ON);
  const seen = useRef({ live: false, mic: false, cam: false });
  useEffect(() => {
    // Before the room is live no device is on, so what a button was pressed to is what to keep.
    if (!seen.current.live) last.current = { ...last.current, ...pressed.current };
    if (LIVE.has(status)) {
      const { mic, cam } = last.current;
      const was = seen.current;
      last.current = {
        ...last.current,
        mic: isWanted({ isOn: micOn, wasOn: was.mic, asked: mic, tried }),
        cam: isWanted({ isOn: camOn, wasOn: was.cam, asked: cam, tried }),
      };
      seen.current = { live: true, mic: was.mic || micOn, cam: was.cam || camOn };
      dropCarriedMedia();
    }
    if (status === 'moved') carryMedia(room, last.current);
  }, [room, status, micOn, camOn, tried, pressed]);
}
