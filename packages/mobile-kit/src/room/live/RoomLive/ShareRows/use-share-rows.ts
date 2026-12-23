import { createVideoStore, useVideoShare } from '@ab/client-core/video';
import { useState } from 'react';
import { stageFlags } from '../RoomStage/room-stage.helpers';
import { shareButtons } from '../RoomStage';
import type { ShareRowsProps } from './ShareRows.types';
import { foldRows, screenPinned } from './share-rows.helpers';

/** A room with no link video: its switch is off, so it offers nothing. */
const NO_VIDEO = {
  video: createVideoStore({ identity: 'none', role: 'guardian' }, () => 0),
  enabled: false,
};

/**
 * With a page or the board on the stage the secondary share rows fold behind «more» so the page
 * keeps the screen; they stay mounted, so a sheet one of them opened survives the fold.
 */
export function useShareRows(props: ShareRowsProps) {
  const [open, setOpen] = useState(false);
  const { board, books, screen } = props;
  const pinned = screenPinned(screen.own);
  const hidden = {
    video: useVideoShare(props.video ?? NO_VIDEO).shown,
    board: board.canOpen && !board.shown,
    screen: screen.own.offer !== null && !pinned,
  };
  return {
    ...foldRows({ folded: !stageFlags(props).grid, open, pinned, hidden }),
    share: shareButtons({ board, canShareBooks: books.canShare }),
    open,
    toggle: () => setOpen(!open),
  };
}
