import type { RoomBoard } from '@ab/client-core/board';
import type { RoomTile } from '../../../model/room-types';

export interface DrawSwitchProps {
  person: RoomTile;
  board: RoomBoard;
}
