import { useRef } from 'react';
import { useWindowDimensions, type LayoutChangeEvent } from 'react-native';
import { useA11yPref } from '../../../../ui';
import { useScrollHint } from '../use-scroll-hint';
import { revealAt } from './share-rows.helpers';

interface RowsScrollInput {
  open: boolean;
  /** The last row shows while folded: a running share's stop, or a line to read. */
  pinned: boolean;
}

/**
 * Where the area is as low as one button, the rows it cuts come into sight by themselves: a new
 * one at the press on «more»; folded, the pinned row, or else «more».
 */
export function useRowsScroll({ open, pinned }: RowsScrollInput) {
  const { scroll, hint } = useScrollHint();
  const still = useA11yPref('reduceMotion');
  const { fontScale } = useWindowDimensions();
  const area = useRef(0);
  const opening = useRef(false);
  const toPinned = () => scroll.current?.scrollToEnd({ animated: false });
  const toTop = () => scroll.current?.scrollTo({ y: 0, animated: false });
  const folded = pinned ? toPinned : toTop;
  return {
    scroll,
    turned: (opens: boolean) => {
      opening.current = opens;
    },
    onArea: ({ nativeEvent }: LayoutChangeEvent) => {
      area.current = nativeEvent.layout.height;
      if (pinned && !open) toPinned();
    },
    onContent: () => {
      hint();
      if (!open) folded();
    },
    /** React Native tells it after the area's own height, so that one is the new one here. */
    onRevealed: ({ nativeEvent }: LayoutChangeEvent) => {
      if (!opening.current) return;
      opening.current = false;
      const y = revealAt({ above: nativeEvent.layout.y, area: area.current, fontScale });
      scroll.current?.scrollTo({ y, animated: !still });
    },
  };
}
