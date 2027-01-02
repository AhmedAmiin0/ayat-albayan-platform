import type { HrPartState } from '@ab/shared';
import type { PartSwitches } from '@/features/people/staff/settings/PartsTab/PartsTab.types';

export interface ModuleBannerProps {
  on: boolean;
  /** The parts the module's switch governs. */
  parts: HrPartState[];
  switches: PartSwitches;
}
