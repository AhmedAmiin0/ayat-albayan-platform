import type { ComponentType } from 'react';
import type { SalesStudentDetails } from '@ab/shared';

/** What a slot under the package cancel gets: the file, her chat phone and whether it is hers. */
export interface PackageLinkSlotProps {
  data: SalesStudentDetails;
  phone: string | null;
  mine: boolean;
}

export interface SalesStudentScreenProps {
  /** The card link of an unpaid package; the app's route fills it (it lives in sales-subscribe). */
  packageLink?: ComponentType<PackageLinkSlotProps> | undefined;
}

/** The loaded file with what the screen derives from it. */
export interface SalesStudentView {
  data: SalesStudentDetails;
  mine: boolean;
  acts: boolean;
  phone: string | null;
  about: string[];
  subtitle: string;
}
