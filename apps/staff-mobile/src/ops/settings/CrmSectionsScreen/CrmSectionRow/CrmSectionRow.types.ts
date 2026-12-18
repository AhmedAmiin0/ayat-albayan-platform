import type { CrmSection } from '@ab/settings';
import type { CrmSectionState } from '@ab/shared';

export interface CrmSectionRowProps {
  state: CrmSectionState;
  canWrite: boolean;
  onToggle: (section: CrmSection, on: boolean) => void;
}
