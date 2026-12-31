import type { RoomPlatform } from '../../model/room-types';
import type { useRoomPreview } from '../../state/use-room-preview';

export interface RoomPreviewProps {
  PreviewVideo: RoomPlatform['PreviewVideo'];
  preview: ReturnType<typeof useRoomPreview>;
  /** The choice is kept and the next lesson opens straight away. */
  remembers: boolean;
  onJoin: () => void;
}
