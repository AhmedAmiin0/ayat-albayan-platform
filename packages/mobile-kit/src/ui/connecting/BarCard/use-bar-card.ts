import { t } from '../../../lib/i18n/i18n';
import { useTheme } from '../../../theme';
import { barLook } from './bar-look';
import type { BarCardView, ShownPhase } from './BarCard.types';

export function useBarCard(phase: ShownPhase): BarCardView {
  const { color } = useTheme();
  const c = t.mobile.connection;
  const title = phase === 'connected' ? c.connected : c.connecting;
  const hint = phase === 'check' ? c.checkInternet : null;
  const label = hint === null ? title : `${title} ${hint}`;
  return { look: barLook(phase, color), title, hint, label };
}
