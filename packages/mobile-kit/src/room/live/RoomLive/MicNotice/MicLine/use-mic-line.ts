import { useRef } from 'react';
import type { ScrollView } from 'react-native';

/** iOS shows a scroll bar only while a finger moves it, so it flashes when the line is laid out. */
export function useMicLine() {
  const scroll = useRef<ScrollView>(null);
  return { scroll, hint: () => scroll.current?.flashScrollIndicators() };
}
