import { useRef, type RefObject } from 'react';
import type {
  FlatList,
  LayoutChangeEvent,
  NativeScrollEvent,
  NativeSyntheticEvent,
} from 'react-native';

interface ListHandlers {
  onScroll: (e: NativeSyntheticEvent<NativeScrollEvent>) => void;
  onLayout: (e: LayoutChangeEvent) => void;
}

interface View {
  offset: number;
  height: number;
}

/** The list changed height while its reader was on the newest message. */
const resizedAtNewest = (was: View, height: number, near: number): boolean =>
  height !== was.height && was.offset <= near;

/**
 * Keeps the newest message whole whenever the list's height changes (the composer grows, a tab, a
 * warning or the reopen row comes or goes): kept-position scrolling may nudge an inverted list off
 * offset 0 as its viewport shrinks, which cut the newest bubble at the bottom edge. A reader
 * scrolled up into older messages (past `near`) stays where she is.
 */
export function useStayAtNewest<T>(
  list: RefObject<FlatList<T> | null>,
  own: ListHandlers,
  near: number,
): ListHandlers {
  const view = useRef<View>({ offset: 0, height: 0 });
  return {
    onScroll: (e) => {
      view.current.offset = e.nativeEvent.contentOffset.y;
      own.onScroll(e);
    },
    onLayout: (e) => {
      const { height } = e.nativeEvent.layout;
      const keep = resizedAtNewest(view.current, height, near);
      view.current.height = height;
      own.onLayout(e);
      if (keep) list.current?.scrollToOffset({ offset: 0, animated: false });
    },
  };
}
