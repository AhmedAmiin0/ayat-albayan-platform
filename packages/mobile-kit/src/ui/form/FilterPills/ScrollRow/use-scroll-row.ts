import { useRef } from 'react';
import type { LayoutChangeEvent, ScrollView } from 'react-native';
import type { PillsRowProps } from '../FilterPills.types';

/** How far before the picked pill the row stops, so its edge is not flush with the screen. */
const LEAD_IN = 16;

/** Scrolls the row to the picked pill the moment that pill is laid out (only with `follow`). */
export function useScrollRow(follow: PillsRowProps['follow']) {
  const ref = useRef<ScrollView>(null);
  const onSlotLayout = (value: string, e: LayoutChangeEvent) => {
    if (follow?.picked !== value) return;
    ref.current?.scrollTo({ x: Math.max(0, e.nativeEvent.layout.x - LEAD_IN), animated: false });
  };
  return { ref, onSlotLayout };
}
