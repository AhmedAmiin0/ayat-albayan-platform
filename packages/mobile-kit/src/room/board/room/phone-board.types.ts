import type { RoomBoard } from '@ab/client-core/board';
import type { JoinRole } from '@ab/schedule';
import type { RoomData } from '../../model/room-data.types';
import type { RoomSnapshot } from '../../model/room-types';

/** What the app that opened the room says about the whiteboard. */
export interface BoardRoomOptions {
  /** settings.classroom_phone_board_enabled: off leaves the board to the web's board video. */
  enabled: boolean;
}

export interface PhoneBoardInput {
  room: RoomData;
  snap: Pick<RoomSnapshot, 'status' | 'tiles'>;
  role: JoinRole | null;
  options: BoardRoomOptions;
}

/** The room's whiteboard for this viewer on a phone. */
export interface PhoneBoard {
  board: RoomBoard;
  /** The switch on and the staff opened it: the board takes the stage. */
  shown: boolean;
  /** The staff's board button: the switch on. */
  canOpen: boolean;
}
