import type { HrPartState, HrSettingsView } from '@ab/shared';
import type { PartSwitches } from '@/features/people/staff/settings/PartsTab/PartsTab.types';

export interface PartRowProps {
  row: HrPartState;
  settings: HrSettingsView;
  switches: PartSwitches;
}
