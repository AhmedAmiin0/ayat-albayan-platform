import type { StaffPerson } from '@ab/shared';

export interface StaffPickerProps {
  /** What the person is chosen for; the group's name. */
  legend: string;
  /** Said under the search, such as what «nobody» leads to. */
  hint?: string;
  /** Whoever is asked about themselves: they are not among the choices. */
  exceptId?: string;
  value: StaffPerson | null;
  onChange: (person: StaffPerson | null) => void;
}
