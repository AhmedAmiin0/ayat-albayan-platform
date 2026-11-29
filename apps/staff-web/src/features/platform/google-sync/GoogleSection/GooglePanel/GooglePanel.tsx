import { GOOGLE_PANELS } from './google-panels';
import type { GooglePanelProps } from './GooglePanel.types';

export function GooglePanel({ tab, status, onNote }: GooglePanelProps) {
  return GOOGLE_PANELS[tab]({ status, onNote });
}
