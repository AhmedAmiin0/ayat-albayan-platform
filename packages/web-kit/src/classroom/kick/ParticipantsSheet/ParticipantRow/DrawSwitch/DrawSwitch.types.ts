import type { BoardController } from '@ab/web-kit/classroom/board/use-board';
import type { TileView } from '@ab/web-kit/classroom/room/components/room-types';

export interface DrawSwitchProps {
  tile: TileView;
  board: Pick<BoardController, 'canManage' | 'state' | 'allowDrawer'>;
}
