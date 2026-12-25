import type { DepartmentRowProps } from '@/features/people/staff/settings/DepartmentsTab/DepartmentRow/DepartmentRow.types';

export interface LeaderProps {
  department: DepartmentRowProps['department'];
  onChoose: DepartmentRowProps['onEdit'];
}
