import type { StaffPerson } from '@ab/shared';

export interface StaffPickerProps {
  /** What the person is chosen for; the group's name. */
  legend: string;
  value: StaffPerson | null;
  onChange: (person: StaffPerson | null) => void;
}
