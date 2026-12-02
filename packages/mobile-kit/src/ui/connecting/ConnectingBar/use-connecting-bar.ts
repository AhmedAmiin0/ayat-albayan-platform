import { useState } from 'react';
import { useConnectivity } from '../../../lib/connectivity/use-connectivity';
import { useA11yPref } from '../../primitives/use-a11y-pref';
import type { ShownPhase } from '../BarCard';
import { useAnnounce } from '../use-announce';
import { useBarPhase } from '../use-bar-phase';
import { useBarReveal } from '../use-bar-reveal';
import type { ConnectingBarProps } from './ConnectingBar.types';

/** The bar's phase, the words it keeps while closing, and its reveal animation. */
export function useConnectingBar(store: NonNullable<ConnectingBarProps['store']>) {
  const phase = useBarPhase(useConnectivity(store));
  const still = useA11yPref('reduceMotion');
  // The card keeps its last words while it closes.
  const [shown, setShown] = useState<ShownPhase | null>(phase === 'hidden' ? null : phase);
  if (phase !== 'hidden' && shown !== phase) setShown(phase);
  const [content, setContent] = useState(0);
  const onClosed = () => setShown(null);
  const { height, opacity } = useBarReveal({ open: phase !== 'hidden', content, still, onClosed });
  useAnnounce(phase);
  return { shown, still, height, opacity, setContent };
}
