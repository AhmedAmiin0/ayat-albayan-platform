import type { RoomPlatform } from '../../model/room-types';
import type { useRoomPreview } from '../../state/use-room-preview';

export interface RoomPreviewProps {
  PreviewVideo: RoomPlatform['PreviewVideo'];
  preview: ReturnType<typeof useRoomPreview>;
  onJoin: () => void;
}
