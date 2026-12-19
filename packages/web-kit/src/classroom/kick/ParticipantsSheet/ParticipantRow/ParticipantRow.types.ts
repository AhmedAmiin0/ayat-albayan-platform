import type { BoardController } from '@ab/web-kit/classroom/board/use-board';
import type { KickController } from '@ab/web-kit/classroom/kick/use-kick';
import type { MuteController } from '@ab/web-kit/classroom/mute/use-mute';
import type { TileView } from '@ab/web-kit/classroom/room/components/room-types';
import type { RoomVideo } from '@ab/web-kit/classroom/room/video/room-video.types';
import type { ShareRequests } from '@ab/web-kit/classroom/share/use-share-requests';
import type { BookPermRow } from './BookPermSwitch';

export interface ParticipantRowProps {
  tile: TileView;
  kick: KickController;
  mute: MuteController;
  board: BoardController;
  /** The room's video: a family seat's row gets the «Play a video for everyone» switch. */
  video?: RoomVideo | undefined;
  /** More than one family seat in the room. */
  group: boolean;
  /** The screen grants: a granted seat's row can stop its share. */
  share?: ShareRequests | undefined;
  /** The shared book's student switch; null while no book is open. */
  perm?: BookPermRow | null | undefined;
}
