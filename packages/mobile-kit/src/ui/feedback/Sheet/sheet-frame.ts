import type { SnapPoint } from '@expo/ui';
import type { ViewStyle } from 'react-native';
import { space } from '../../../theme';
import type { SheetSize } from './Sheet.types';

/** The native sheet keeps its content above the home indicator and Android's navigation bar. */
export const SHEET_PADDING = { top: space[2], bottom: space[6], left: space[4], right: space[4] };

const LARGE: SnapPoint[] = ['half', 'full'];
const LARGE_STILL: SnapPoint[] = ['full'];

/** Material never draws a bottom sheet wider than this (BottomSheetDefaults.SheetMaxWidth). */
const SHEET_MAX_WIDTH = 640;

/** The share of the window a content-fit sheet may fill: its handle and the bars sit above. */
const FIT_MAX_HEIGHT = 0.75;

/** Android's sheet pads in React Native: Material's own content padding pushed the rows aside. */
const PADDED: ViewStyle = {
  paddingTop: SHEET_PADDING.top,
  paddingBottom: SHEET_PADDING.bottom,
  paddingHorizontal: SHEET_PADDING.left,
  gap: space[3],
};

/** Only a large sheet rests at half height, and Reduce Motion skips that step. */
export const hasHalfStop = (size: SheetSize, still: boolean): boolean => size === 'large' && !still;

/** No snap points lets the native sheet fit its content. */
export function snapPointsOf(size: SheetSize, still: boolean): SnapPoint[] | undefined {
  if (size === 'fit') return undefined;
  return hasHalfStop(size, still) ? LARGE : LARGE_STILL;
}

/**
 * A content-fit root is laid out at its own size, so it takes the sheet's width itself and stops
 * short of the window; a large one fills the sheet from a zero basis, so a scroll body is bounded.
 */
function rootOf(fit: boolean, width: number, windowHeight: number): ViewStyle {
  return fit
    ? { ...PADDED, width, maxHeight: windowHeight * FIT_MAX_HEIGHT }
    : { ...PADDED, flexGrow: 1, height: 0 };
}

/** Android's Material sheet: its host, whether it rests at half height, and the hosted root. */
export function materialFrameOf(
  size: SheetSize,
  still: boolean,
  window: { width: number; height: number },
) {
  const width = Math.min(window.width, SHEET_MAX_WIDTH);
  const fit = size === 'fit';
  const host: ViewStyle = { position: 'absolute', width };
  return {
    host,
    fit,
    skipHalf: !hasHalfStop(size, still),
    root: rootOf(fit, width, window.height),
  };
}
