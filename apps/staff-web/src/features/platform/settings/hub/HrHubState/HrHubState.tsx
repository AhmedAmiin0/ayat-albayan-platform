import { HubStateText } from '@/features/platform/settings/hub/HubStateText';
import { useHrHubState } from './use-hr-hub-state';

/** How many of the five staff parts work now. */
export function HrHubState() {
  const text = useHrHubState();
  return <HubStateText text={text} />;
}
