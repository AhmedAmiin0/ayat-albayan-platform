import { createVideoStore, useVideoShare } from '@ab/client-core/video';
import { useState } from 'react';
import { stageFlags } from '../RoomStage/room-stage.helpers';
import { shareButtons } from '../RoomStage';
import type { ShareRowsProps } from './ShareRows.types';
import { foldCause, foldRows, screenPinned } from './share-rows.helpers';

/** A room with no link video: its switch is off, so it offers nothing. */
const NO_VIDEO = {
  video: createVideoStore({ identity: 'none', role: 'guardian' }, () => 0),
  enabled: false,
};

/**
 * With a page or the board on the stage, or the microphone card up, the secondary share rows fold
 * behind «more», closed at each new cause; they stay mounted, so a sheet one of them opened
 * survives the fold.
 */
export function useShareRows(props: ShareRowsProps) {
  const [open, setOpen] = useState(false);
  const { board, books, screen } = props;
  const cause = foldCause({
    grid: stageFlags(props).grid,
    card: props.controls.micOff !== null,
    family: screen.own.family,
  });
  const [was, setWas] = useState(cause);
  if (was !== cause) {
    setWas(cause);
    setOpen(false);
  }
  const pinned = screenPinned(screen.own);
  const hidden = {
    video: useVideoShare(props.video ?? NO_VIDEO).shown,
    board: board.canOpen && !board.shown,
    screen: screen.own.offer !== null && !pinned,
  };
  return {
    ...foldRows({ folded: cause !== null, open, pinned, hidden }),
    share: shareButtons({ board, canShareBooks: books.canShare }),
    open,
    toggle: () => setOpen(!open),
  };
}
