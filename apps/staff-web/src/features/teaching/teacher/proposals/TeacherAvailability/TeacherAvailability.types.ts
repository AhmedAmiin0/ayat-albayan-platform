import type { TeacherMe } from '@ab/schedule';
import type { AvailabilityTab } from './availability-tab.schemas';

export interface TeacherAvailabilityProps {
  me: TeacherMe;
  tab: AvailabilityTab;
  onTab: (tab: AvailabilityTab) => void;
}
