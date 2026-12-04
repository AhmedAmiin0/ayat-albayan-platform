import type { WaveSeek } from './Waveform.types';

export const STEP_S = 5;
const ACTIONS = [{ name: 'increment' }, { name: 'decrement' }] as const;

/** What the screen reader gets: the adjustable value and its ±5 s actions once loaded. */
export function a11yOf(seek: WaveSeek | undefined) {
  if (!seek)
    return { accessible: false, importantForAccessibility: 'no-hide-descendants' } as const;
  const value = { min: 0, max: Math.round(seek.max), now: Math.round(seek.now), text: seek.text };
  return {
    accessible: true,
    importantForAccessibility: 'yes',
    accessibilityValue: value,
    accessibilityActions: ACTIONS,
  } as const;
}

export const claim = (): boolean => true;

// A drag along the bars is a seek, never the list's scroll or the bubble's swipe-to-reply.
export const keep = (): boolean => false;
