import type { MediaChoice, RoomSnapshot } from '@ab/web-kit/classroom/room/components/room-types';

export interface CarryMediaInput {
  room: string;
  snap: Pick<RoomSnapshot, 'status' | 'micOn' | 'camOn'>;
  /** What this join started with; none: the client's default. */
  media: MediaChoice | undefined;
}
