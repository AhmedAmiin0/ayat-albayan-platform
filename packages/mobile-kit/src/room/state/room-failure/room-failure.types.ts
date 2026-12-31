import type { RoomKind } from '@ab/schedule';

/** The room whose join was refused. */
export interface RefusedRoom {
  kind: RoomKind;
  /** The zone its times are told in; the viewer's own when absent. */
  tz?: string | undefined;
}
