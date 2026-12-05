import { formatClock, progressOf, seekAtPoint, SKIP_SECONDS } from '@ab/client-core';
import { useState } from 'react';
import { I18nManager } from 'react-native';
import { t } from '../../../../lib/i18n/i18n';
import { shape, type, useTheme } from '../../../../theme';
import type { ProgressBarProps, ProgressBarView } from './ProgressBar.types';

const STEP: Readonly<Record<string, number>> = { increment: 1, decrement: -1 };
const ACTIONS = [{ name: 'increment' }, { name: 'decrement' }] as const;
const TRACK = 6;

/** A screen reader swipes it 10 s; an unknown length shows a dash. */
export function useProgressBar({ position, duration, seek }: ProgressBarProps): ProgressBarView {
  const { color } = useTheme();
  const [width, setWidth] = useState(0);
  const at = formatClock(position);
  const total = duration > 0 ? formatClock(duration) : '—';
  const bar = { height: TRACK, borderRadius: shape.radius.pill };
  return {
    at,
    total,
    spoken: t.audioPlayer.position.replace('{at}', at).replace('{total}', total),
    actions: ACTIONS,
    onAction: (e) => seek(position + (STEP[e.nativeEvent.actionName] ?? 0) * SKIP_SECONDS),
    onLayout: (e) => setWidth(e.nativeEvent.layout.width),
    claim: () => true,
    touch: (e) =>
      seek(seekAtPoint({ x: e.nativeEvent.locationX, width, duration, rtl: I18nManager.isRTL })),
    hit: { height: shape.control.touch, justifyContent: 'center' },
    track: { ...bar, backgroundColor: color.sunk },
    fill: {
      ...bar,
      width: `${Math.round(progressOf(position, duration) * 100)}%`,
      backgroundColor: color.lapisFill,
    },
    clock: { fontSize: type.size.xs, color: color.ink3, fontVariant: ['tabular-nums'] },
  };
}
