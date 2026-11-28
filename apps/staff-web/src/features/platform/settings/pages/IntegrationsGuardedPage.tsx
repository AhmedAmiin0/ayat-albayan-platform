import { LeaveGuard } from '@/features/platform/settings/values/sheet/LeaveGuard';
import { IntegrationsPage } from './IntegrationsPage';

export function IntegrationsGuardedPage() {
  return <IntegrationsPage renderGuard={(names) => <LeaveGuard names={names} />} />;
}
