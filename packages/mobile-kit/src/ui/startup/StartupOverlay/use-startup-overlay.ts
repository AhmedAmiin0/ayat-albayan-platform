import { useIsRestoring, useQueryClient } from '@tanstack/react-query';
import { useA11yPref } from '../../primitives/use-a11y-pref';
import { hasSavedData, startupMode } from '../startup-mode';
import { useHandOff } from '../use-hand-off';
import type { StartupOverlayProps, StartupOverlayView } from './StartupOverlay.types';

export function useStartupOverlay({
  ready,
}: Pick<StartupOverlayProps, 'ready'>): StartupOverlayView {
  const client = useQueryClient();
  const restoring = useIsRestoring();
  const still = useA11yPref('reduceMotion');
  const { opacity, gone } = useHandOff({ ready, still });
  const mode = startupMode({ restoring, hasSaved: !restoring && hasSavedData(client) });
  return { opacity, hidden: gone && ready, mode };
}
