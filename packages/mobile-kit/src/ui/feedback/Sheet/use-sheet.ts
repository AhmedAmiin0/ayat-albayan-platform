import { useRef } from 'react';
import { useWindowDimensions, type Text } from 'react-native';
import { useA11yPref } from '../../primitives/use-a11y-pref';
import { materialFrameOf, SHEET_PADDING, snapPointsOf } from './sheet-frame';
import type { SheetProps } from './Sheet.types';
import { useSheetFocus } from '../use-sheet-focus';
import { useSheetMount } from '../use-sheet-mount';

/**
 * One hook for both platform files: `padding` and `snapPoints` go to the universal sheet (iOS),
 * `sheet`, `mounted` and `frame` to Android's Material one.
 */
export function useSheet({ open, size = 'fit', scroll, returnFocus }: SheetProps) {
  const title = useRef<Text>(null);
  const still = useA11yPref('reduceMotion');
  const window = useWindowDimensions();
  const mount = useSheetMount(open);
  useSheetFocus(open, title, returnFocus);
  return {
    title,
    padding: SHEET_PADDING,
    snapPoints: snapPointsOf(size, still),
    ...mount,
    frame: materialFrameOf({ size, scroll, still }, window),
  };
}
