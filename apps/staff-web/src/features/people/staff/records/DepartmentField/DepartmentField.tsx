import { LoadedSelect } from '@/features/people/staff/records/LoadedSelect';
import type { DepartmentFieldProps } from './DepartmentField.types';
import { useDepartmentField } from './use-department-field';

/** The department of one person. */
export function DepartmentField(props: DepartmentFieldProps) {
  const field = useDepartmentField(props);
  return <LoadedSelect {...field} />;
}
