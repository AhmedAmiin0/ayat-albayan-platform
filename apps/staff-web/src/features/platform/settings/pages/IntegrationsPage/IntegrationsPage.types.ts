import type { ReactNode } from 'react';
import type { IntegrationsTab } from '@/features/platform/integrations';

export interface IntegrationsPageProps {
  tab: IntegrationsTab;
  onTab: (tab: IntegrationsTab) => void;
  /** Asks before leaving with unsaved values (the route passes LeaveGuard). */
  renderGuard?: ((names: readonly string[]) => ReactNode) | undefined;
}
