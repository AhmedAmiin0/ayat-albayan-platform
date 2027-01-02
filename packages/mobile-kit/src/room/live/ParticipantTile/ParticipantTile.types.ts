import type { RoomPlatform, RoomTile } from '../../model/room-types';

export interface TileActions {
  /** One's own front camera is mirrored, like a mirror. */
  front: boolean;
  switchCamera: () => void;
  /** The camera is changing sides, or opening again. */
  switching: boolean;
  zoom: (key: string) => void;
  zoomed: string | null;
}

export interface ParticipantTileProps {
  tile: RoomTile;
  Video: RoomPlatform['Video'];
  actions: TileActions;
}
