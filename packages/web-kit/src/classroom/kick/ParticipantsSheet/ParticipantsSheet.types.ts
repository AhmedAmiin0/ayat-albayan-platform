import type { BoardController } from '@ab/web-kit/classroom/board/use-board';
import type { KickController } from '@ab/web-kit/classroom/kick/use-kick';
import type { MuteController } from '@ab/web-kit/classroom/mute/use-mute';
import type { RoomBooks } from '@ab/web-kit/classroom/room/books/room/room-books.types';
import type { TileView } from '@ab/web-kit/classroom/room/components/room-types';
import type { RoomVideo } from '@ab/web-kit/classroom/room/video/room-video.types';
import type { ShareRequests } from '@ab/web-kit/classroom/share/use-share-requests';

export interface ParticipantsSheetProps {
  tiles: TileView[];
  kick: KickController;
  mute: MuteController;
  board: BoardController;
  onClose: () => void;
  /** The room's shared book: its student switch on the family's rows. */
  books?: RoomBooks | undefined;
  video?: RoomVideo | undefined;
  share?: ShareRequests | undefined;
}
