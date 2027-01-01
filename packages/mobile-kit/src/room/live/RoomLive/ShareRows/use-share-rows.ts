import { createVideoStore, useVideoShare } from '@ab/client-core/video';
import { useState } from 'react';
import { useWindowDimensions } from 'react-native';
import { stageFlags } from '../RoomStage/room-stage.helpers';
import { shareButtons } from '../RoomStage';
import type { ShareRowsProps } from './ShareRows.types';
import {
  foldCause,
  foldRows,
  hasCard,
  moreBox,
  rowsBox,
  rowsGiveWay,
  screenPinned,
} from './share-rows.helpers';
import { useRowsScroll } from './use-rows-scroll';

/** A room with no link video: its switch is off, so it offers nothing. */
const NO_VIDEO = {
  video: createVideoStore({ identity: 'none', role: 'guardian' }, () => 0),
  enabled: false,
};

/**
 * With a page or the board on the stage, or a device’s card up, the secondary share rows fold
 * behind «more», closed at each new cause; they stay mounted, so a sheet one of them opened
 * survives the fold.
 */
export function useShareRows(props: ShareRowsProps) {
  const [open, setOpen] = useState(false);
  const { board, books, screen } = props;
  const { fontScale } = useWindowDimensions();
  const card = hasCard(props.controls);
  const cause = foldCause({ grid: stageFlags(props).grid, card, family: screen.own.family });
  const [was, setWas] = useState(cause);
  if (was !== cause) {
    setWas(cause);
    setOpen(false);
  }
  const pinned = screenPinned(screen.own);
  const { turned, ...scroll } = useRowsScroll({ open, pinned });
  const hidden = {
    video: useVideoShare(props.video ?? NO_VIDEO).shown,
    board: board.canOpen && !board.shown,
    screen: screen.own.offer !== null && !pinned,
  };
  const rows = foldRows({ folded: cause !== null, open, pinned, hidden });
  const share = shareButtons({ board, canShareBooks: books.canShare });
  const { mushaf } = props;
  const givesWay = rowsGiveWay({ more: rows.more, own: screen.own, share, mushaf, hidden });
  return {
    ...rows,
    ...scroll,
    box: rowsBox(givesWay, fontScale),
    moreBox: moreBox(card),
    share,
    open,
    toggle: () => {
      turned(!open);
      setOpen(!open);
    },
  };
}
