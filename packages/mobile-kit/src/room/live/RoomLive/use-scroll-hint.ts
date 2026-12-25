import { useRef } from 'react';
import type { ScrollView } from 'react-native';

/** iOS shows a scroll bar only while a finger moves it, so it flashes when the part is laid out. */
export function useScrollHint() {
  const scroll = useRef<ScrollView>(null);
  return { scroll, hint: () => scroll.current?.flashScrollIndicators() };
}
