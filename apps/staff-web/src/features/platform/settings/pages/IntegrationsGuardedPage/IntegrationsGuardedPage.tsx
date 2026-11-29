import { LeaveGuard } from '@/features/platform/settings/values/sheet/LeaveGuard';
import {
  IntegrationsPage,
  type IntegrationsPageProps,
} from '@/features/platform/settings/pages/IntegrationsPage';

export function IntegrationsGuardedPage(props: Omit<IntegrationsPageProps, 'renderGuard'>) {
  return <IntegrationsPage {...props} renderGuard={(names) => <LeaveGuard names={names} />} />;
}
