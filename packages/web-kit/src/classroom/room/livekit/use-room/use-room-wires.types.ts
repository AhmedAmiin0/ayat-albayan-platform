import type { MediaFailure, RoomSnapshot } from '@ab/web-kit/classroom/room/components/room-types';
import type { ConnectionInput, RoomController } from './use-room.types';

export interface WiresInput {
  /** The lesson has a text chat. */
  chat: boolean;
  onLost: (loss: MediaFailure) => void;
  onSnap: (snap: RoomSnapshot) => void;
}

export interface RoomWires
  extends
    Pick<RoomController, 'onData' | 'onModerated' | 'onPresence'>,
    Pick<ConnectionInput, 'wire'> {}
