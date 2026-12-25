import type { RoomPlatform } from '../../model/room-types';
import type { useRoomPreview } from '../../state/use-room-preview';

export interface RoomPreviewProps {
  PreviewVideo: RoomPlatform['PreviewVideo'];
  preview: Omit<ReturnType<typeof useRoomPreview>, 'wanted'>;
  onJoin: () => void;
}
