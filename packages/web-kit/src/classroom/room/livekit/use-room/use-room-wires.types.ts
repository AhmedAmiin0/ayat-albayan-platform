import type {
  MediaFailure,
  ModeratedEvent,
  RoomSnapshot,
} from '@ab/web-kit/classroom/room/components/room-types';
import type { ConnectionInput, RoomController } from './use-room.types';

export interface WiresInput {
  /** The lesson has a text chat. */
  chat: boolean;
  onModerated: (event: ModeratedEvent) => void;
  onFailed: (failure: MediaFailure) => void;
  onLost: (loss: MediaFailure) => void;
  onSnap: (snap: RoomSnapshot) => void;
}

export interface RoomWires
  extends Pick<RoomController, 'onData' | 'onPresence'>, Pick<ConnectionInput, 'wire'> {}
