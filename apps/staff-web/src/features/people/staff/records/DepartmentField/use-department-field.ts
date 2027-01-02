import { useQuery } from '@tanstack/react-query';
import { t } from '@ab/web-kit';
import { departments } from '@/features/people/staff/api';
import { departmentOptions } from '@/features/people/staff/records/person-fields';
import type { DepartmentFieldProps } from './DepartmentField.types';

export function useDepartmentField({ value, onChange, kept }: DepartmentFieldProps) {
  const groups = useQuery(departments);
  const options = departmentOptions(groups.data?.items, kept);
  return {
    select: { label: t.hr.newPerson.department, options, value, onChange },
    waiting: groups.isPending,
    failed: groups.isLoadingError,
    failure: t.hr.departments.loadError,
    onRetry: () => void groups.refetch(),
  };
}
