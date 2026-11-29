import { formatClock, progressOf, seekAtPoint, SKIP_SECONDS } from '@ab/client-core';
import { useState } from 'react';
import {
  I18nManager,
  type AccessibilityActionEvent,
  type GestureResponderEvent,
} from 'react-native';
import { type, useTheme } from '../../../../theme';
import type { SeekBarProps } from './ProgressBar.types';

const STEP: Readonly<Record<string, number>> = { increment: 1, decrement: -1 };
export function useProgressBar({
  position,
  duration,
  seek,
}: Pick<SeekBarProps, 'position' | 'duration' | 'seek'>) {
  const { color } = useTheme();
  const [width, setWidth] = useState(0);
  const share = progressOf(position, duration);
  const total = duration > 0 ? formatClock(duration) : '—';
  const at = formatClock(position);
  const small = {
    fontSize: type.size.xs,
    color: color.ink3,
    fontVariant: ['tabular-nums' as const],
  };
  const touch = (e: GestureResponderEvent) =>
    seek(seekAtPoint({ x: e.nativeEvent.locationX, width, duration, rtl: I18nManager.isRTL }));
  const onAction = (e: AccessibilityActionEvent) =>
    seek(position + (STEP[e.nativeEvent.actionName] ?? 0) * SKIP_SECONDS);
  return { color, setWidth, share, total, at, small, touch, onAction };
}
