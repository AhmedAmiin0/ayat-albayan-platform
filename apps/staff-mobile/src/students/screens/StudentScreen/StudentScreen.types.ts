import type { ComponentType } from 'react';

/** What the slot under the course gets: the student, and the family's chat. */
export interface StudentLinkSlotProps {
  studentId: string;
  phone: string;
}

export interface StudentScreenProps {
  /** The card link of an unpaid package; the page fills it (it lives in sales-subscribe). */
  packageLink?: ComponentType<StudentLinkSlotProps> | undefined;
}
