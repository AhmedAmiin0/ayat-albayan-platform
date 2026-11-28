import { LeaveGuard } from '@/features/platform/settings/values/sheet/LeaveGuard';
import { IntegrationsPage } from '@/features/platform/settings/pages/IntegrationsPage';

export function IntegrationsGuardedPage() {
  return <IntegrationsPage renderGuard={(names) => <LeaveGuard names={names} />} />;
}
