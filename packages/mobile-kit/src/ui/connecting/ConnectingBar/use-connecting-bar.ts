import { useState } from 'react';
import type { LayoutChangeEvent } from 'react-native';
import { connectivity } from '../../../lib/connectivity/connectivity';
import type { ConnectivityStore } from '../../../lib/connectivity/connectivity-store';
import { useConnectivity } from '../../../lib/connectivity/use-connectivity';
import { useA11yPref } from '../../primitives/use-a11y-pref';
import type { ShownPhase } from '../BarCard';
import { useBarPhase } from '../use-bar-phase';
import { useBarReveal } from '../use-bar-reveal';
import { useBarAnnounce } from '../use-bar-announce';

export function useConnectingBar(store: ConnectivityStore = connectivity) {
  const phase = useBarPhase(useConnectivity(store));
  const still = useA11yPref('reduceMotion');
  // The card keeps its last words while it closes.
  const [shown, setShown] = useState<ShownPhase | null>(phase === 'hidden' ? null : phase);
  if (phase !== 'hidden' && shown !== phase) setShown(phase);
  const [content, setContent] = useState(0);
  const onClosed = () => setShown(null);
  const { height, opacity } = useBarReveal({ open: phase !== 'hidden', content, still, onClosed });
  useBarAnnounce(phase);
  const onMeasure = (e: LayoutChangeEvent) => setContent(Math.ceil(e.nativeEvent.layout.height));
  return { shown, still, height, opacity, onMeasure };
}
