import { Children, isValidElement, useRef, type ReactNode } from 'react';
import type { LayoutChangeEvent, ScrollView } from 'react-native';
import type { PillsRowProps } from '../FilterPills.types';
import { DENSE_GAP, SPREAD } from './scroll-row.helpers';

/** How far before the picked pill the row stops, so its edge is not flush with the screen. */
const LEAD_IN = 16;

/** A child's own key without the `.$` React adds in Children.toArray. */
const valueOf = (pill: ReactNode, i: number): string =>
  isValidElement(pill) && pill.key !== null ? pill.key.replace(/^\.\$/, '') : String(i);

/** The row's spacing and, with `follow`, the pills as slots that scroll to the picked one. */
export function useScrollRow(
  row: Pick<PillsRowProps, 'fit' | 'dense' | 'follow' | 'picked' | 'children'>,
) {
  const ref = useRef<ScrollView>(null);
  const onSlotLayout = (value: string, e: LayoutChangeEvent) => {
    if (!row.follow || row.picked !== value) return;
    ref.current?.scrollTo({ x: Math.max(0, e.nativeEvent.layout.x - LEAD_IN), animated: false });
  };
  const slots = Children.toArray(row.children).map((pill, i) => ({
    pill,
    value: valueOf(pill, i),
  }));
  const spread = row.fit ? SPREAD : { gap: row.dense ? DENSE_GAP : 8 };
  return { ref, onSlotLayout, slots, spread, shrink: row.dense ? 1 : 0 };
}
