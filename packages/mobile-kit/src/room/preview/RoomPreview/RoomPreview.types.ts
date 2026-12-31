import type { RoomPlatform } from '../../model/room-types';
import type { useRoomPreview } from '../../state/use-room-preview';

export interface RoomPreviewProps {
  PreviewVideo: RoomPlatform['PreviewVideo'];
  preview: ReturnType<typeof useRoomPreview>;
  /** Joining keeps the choice shown here and the next lesson skips the preview with it. */
  remembers: boolean;
  onJoin: () => void;
}
