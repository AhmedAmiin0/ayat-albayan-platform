import type { HrSettingsView } from '@ab/shared';
import type {
  PartList,
  PartSwitches,
} from '@/features/people/staff/settings/PartsTab/PartsTab.types';

export interface PartRowsProps extends PartList {
  settings: HrSettingsView;
  switches: PartSwitches;
}
