import type { RoomPresence } from '@ab/schedule';
import type { BoardRoomOptions } from '../board';
import type { BookRoomOptions } from '../books';
import type { RoomHost } from '../host/host-types';
import type { MushafRoomOptions } from '../mushaf';
import type { ScreenShareOptions } from '../screen-share';
import type { RoomSessionInput } from '../state/use-room-session';
import type { VideoRoomOptions } from '../video';
import type { BackSource } from './use-leave-guard';

export interface RoomChat {
  unread: number;
  open: () => void;
  /** A trial lesson (the join answer's chat off): hidden (staff), or explained (the family). */
  whenLocked: 'hide' | 'explain';
}

export interface RoomScreenInput extends RoomSessionInput {
  onExit: () => void;
  host?: RoomHost | null | undefined;
  chat?: RoomChat | null | undefined;
  /** Who the lesson says is inside (its `room.inRoom`), where the app knows it. */
  presence?: readonly RoomPresence[] | undefined;
  /** The app leaves the room before opening its web room. */
  onBrowser?: (() => void) | undefined;
  /** The navigator's `beforeRemove`: Android's back asks first while in the room. */
  backSource?: BackSource | undefined;
  /** The shared mushaf page: the admin switch and, for the lesson teacher, the save. */
  mushaf?: MushafRoomOptions | undefined;
  /** The whiteboard drawn on the phone: the admin switch. */
  board?: BoardRoomOptions | undefined;
  /** The lesson's books (docs/74): the admin switch and, for the lesson teacher, the save. */
  books?: BookRoomOptions | undefined;
  /** The watch-together video: the admin switch. */
  video?: VideoRoomOptions | undefined;
  /** The phone's screen share: the admin switch (Android only). */
  share?: ScreenShareOptions | undefined;
}
