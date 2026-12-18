import type { KickController } from '@ab/web-kit/classroom/kick/use-kick';
import type { MuteController } from '@ab/web-kit/classroom/mute/use-mute';
import type { TileView } from '@ab/web-kit/classroom/room/components/room-types';
import type { RoomVideo } from '@ab/web-kit/classroom/room/video/room-video.types';
import type { ShareRequests } from '@ab/web-kit/classroom/share/use-share-requests';

export interface ParticipantsSheetProps {
  tiles: TileView[];
  kick: KickController;
  mute: MuteController;
  onClose: () => void;
  video?: RoomVideo | undefined;
  share?: ShareRequests | undefined;
}
