import type { TileView } from '@ab/web-kit/classroom/room/components/room-types';
import type { RoomVideo } from '@ab/web-kit/classroom/room/video/room-video.types';
import type { ShareRequests } from '@ab/web-kit/classroom/share/use-share-requests';

export interface SeatToolsProps {
  tile: TileView;
  video: RoomVideo | undefined;
  group: boolean;
  share: ShareRequests | undefined;
}
