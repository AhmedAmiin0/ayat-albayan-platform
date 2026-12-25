import { HubStateText } from '@/features/platform/settings/hub/HubStateText';
import { useCrmHubState } from './use-crm-hub-state';

/** "n of 10 on" once the sections answered. */
export function CrmHubState() {
  const text = useCrmHubState();
  return <HubStateText text={text} />;
}
