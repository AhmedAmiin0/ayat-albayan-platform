import { useEffect, useRef, type RefObject } from 'react';
import type { ScrollView } from 'react-native';
import type { AppTextNode } from '@ab/mobile-kit';
import { focusNode } from '@/core/lib/a11y-focus';

/** A form that opened by itself (a new `turn`) takes the reader's focus, the page at its top. */
export function useOpenedForm(turn: number, scroll: RefObject<ScrollView | null>) {
  const heading = useRef<AppTextNode>(null);
  useEffect(() => {
    if (turn === 0) return;
    scroll.current?.scrollTo({ y: 0, animated: false });
    focusNode(heading.current);
  }, [turn, scroll]);
  return heading;
}
