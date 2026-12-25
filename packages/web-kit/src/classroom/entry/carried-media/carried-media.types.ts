import type { RefObject } from 'react';
import type { MediaChoice, RoomSnapshot } from '@ab/web-kit/classroom/room/components/room-types';

export interface CarryMediaInput {
  room: string;
  snap: Pick<RoomSnapshot, 'status' | 'micOn' | 'camOn'>;
  /** What this join started with; none: the client's default. */
  media: MediaChoice | undefined;
  /** What the buttons were last pressed to; nothing: they were not. */
  pressed: RefObject<Partial<MediaChoice>>;
  /** Its start is over: a device that is off now is not still opening. */
  mediaTried: boolean;
}

export interface DeviceSeen {
  isOn: boolean;
  /** Whether it was on in this room before. */
  wasOn: boolean;
  /** Whether the join asked for it. */
  asked: boolean;
  tried: boolean;
}
