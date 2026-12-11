import type { ReactNode } from 'react';
import type { ClassroomsTab } from './classrooms-tab.schemas';

export interface AdminSessionsProps {
  actions?: ReactNode;
  /** The open tab: the day lessons or the internal meetings (one list per view, docs/66 §1). */
  tab?: ClassroomsTab;
  onTab?: (tab: ClassroomsTab) => void;
}
