import { createVideoStore, useVideoShare } from '@ab/client-core/video';
import { useState } from 'react';
import { stageFlags } from '../RoomStage/room-stage.helpers';
import { shareButtons } from '../RoomStage';
import type { ShareRowsProps } from './ShareRows.types';
import { hasMore, screenPinned } from './share-rows.helpers';

/** A room with no link video: its switch is off, so it offers nothing. */
const NO_VIDEO = {
  video: createVideoStore({ identity: 'none', role: 'guardian' }, () => 0),
  enabled: false,
};

const shown = (on: boolean) => (on ? ('flex' as const) : ('none' as const));

/**
 * With a page or the board on the stage the secondary share rows fold behind «more» so the page
 * keeps the screen; they stay mounted, so a sheet one of them opened survives the fold.
 */
export function useShareRows(props: ShareRowsProps) {
  const [open, setOpen] = useState(false);
  const { board, books, screen } = props;
  const folded = !stageFlags(props).grid;
  const video = useVideoShare(props.video ?? NO_VIDEO).shown;
  const pinned = screenPinned(screen.own);
  const more = hasMore({
    video,
    board: board.canOpen && !board.shown,
    screen: screen.own.offer !== null && !pinned,
  });
  const hides = folded && !open;
  return {
    share: shareButtons({ board, canShareBooks: books.canShare }),
    more: folded && more,
    open,
    toggle: () => setOpen(!open),
    extra: shown(!hides),
    screen: shown(!hides || pinned),
  };
}
