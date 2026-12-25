import type { DepartmentRef } from '@ab/shared';

export interface DepartmentFieldProps {
  /** Empty for none. */
  value: string;
  onChange: (value: string) => void;
  /** The one the person is in already: a choice even when it is off or the list is not there. */
  kept?: DepartmentRef | null;
}
