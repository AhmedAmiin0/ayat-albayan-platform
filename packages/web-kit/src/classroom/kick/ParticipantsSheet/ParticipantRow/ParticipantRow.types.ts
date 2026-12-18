import type { BoardController } from '@ab/web-kit/classroom/board/use-board';
import type { KickController } from '@ab/web-kit/classroom/kick/use-kick';
import type { MuteController } from '@ab/web-kit/classroom/mute/use-mute';
import type { TileView } from '@ab/web-kit/classroom/room/components/room-types';
import type { BookPermRow } from './BookPermSwitch';

export interface ParticipantRowProps {
  tile: TileView;
  kick: KickController;
  mute: MuteController;
  board: BoardController;
  /** The shared book's student switch; null while no book is open. */
  perm?: BookPermRow | null | undefined;
}
