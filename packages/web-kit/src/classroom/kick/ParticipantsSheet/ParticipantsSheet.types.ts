import type { BoardController } from '@ab/web-kit/classroom/board/use-board';
import type { KickController } from '@ab/web-kit/classroom/kick/use-kick';
import type { MuteController } from '@ab/web-kit/classroom/mute/use-mute';
import type { TileView } from '@ab/web-kit/classroom/room/components/room-types';

export interface ParticipantsSheetProps {
  tiles: TileView[];
  kick: KickController;
  mute: MuteController;
  board: BoardController;
  onClose: () => void;
}
