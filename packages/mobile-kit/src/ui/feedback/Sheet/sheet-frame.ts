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

/**
 * Android pads in React Native: the hosted root is as wide as the sheet, so padding that Material
 * adds around it would push the rows past the edge.
 */
const PADDED: ViewStyle = {
  paddingTop: SHEET_PADDING.top,
  paddingBottom: SHEET_PADDING.bottom,
  paddingHorizontal: SHEET_PADDING.left,
  gap: space[3],
};

const LARGE_ROOT: ViewStyle = { ...PADDED, flexGrow: 1, height: 0 };
const FIT_INNER: ViewStyle = { ...PADDED, flexShrink: 1 };

/** Only a large sheet rests at half height, and Reduce Motion skips that step. */
export const hasHalfStop = (size: SheetSize, still: boolean): boolean => size === 'large' && !still;

/** No snap points lets the native sheet fit its content. */
export function snapPointsOf(size: SheetSize, still: boolean): SnapPoint[] | undefined {
  if (size === 'fit') return undefined;
  return hasHalfStop(size, still) ? LARGE : LARGE_STILL;
}

/**
 * A large root fills the sheet from a zero basis, so a scroll body is bounded. A content-fit root
 * is laid out at its own size: it takes the sheet's width itself and stops short of the window.
 */
function rootOf(fit: boolean, width: number, windowHeight: number): ViewStyle {
  return fit ? { width, maxHeight: windowHeight * FIT_MAX_HEIGHT } : LARGE_ROOT;
}

/**
 * Android's Material sheet: its host, whether it rests at half height, the hosted root and, for
 * a content-fit sheet, the inner view. The cap is on the root and the padding on the inner view,
 * which may shrink: rows past the cap then scroll inside it, and a short sheet still hugs its
 * rows. A content-fit sheet scrolls its rows unless its owner turns that off.
 */
export function materialFrameOf(
  { size, scroll, still }: { size: SheetSize; scroll?: boolean; still: boolean },
  window: { width: number; height: number },
) {
  const width = Math.min(window.width, SHEET_MAX_WIDTH);
  const fit = size === 'fit';
  const host: ViewStyle = { position: 'absolute', width };
  return {
    host,
    fit,
    skipHalf: !hasHalfStop(size, still),
    scroll: scroll ?? fit,
    root: rootOf(fit, width, window.height),
    inner: fit ? FIT_INNER : undefined,
  };
}
