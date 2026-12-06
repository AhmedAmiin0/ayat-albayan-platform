import type { ReactNode } from 'react';
import type { FilterPill } from '@ab/mobile-kit';
import type { ScheduleStatus } from '@ab/schedule';

export interface SalesScheduleScreenProps {
  asTab?: boolean;
}

export interface ScheduleFiltersProps {
  period: ReactNode;
  teachers: FilterPill<string>[];
  teacherId: string;
  onTeacher: (id: string) => void;
  statuses: FilterPill<ScheduleStatus>[];
  status: ScheduleStatus;
  onStatus: (status: ScheduleStatus) => void;
}
