import { useCrmOn } from '@/inbox/leads/crm/use-crm-on';
import { useCrmViewer } from '@/inbox/leads/crm/use-crm-viewer';

/** The gated list only with the switch on and for a role that reads the inbox. */
export function useCrmListGate(): boolean {
  const on = useCrmOn();
  const viewer = useCrmViewer();
  return on && viewer.can('inbox.read');
}
