import type { SalesStudentSubscription } from '@ab/shared';

/** What a package tells the button: which one it is, and whether anything is paid on it. */
export type LinkablePackage = Pick<SalesStudentSubscription, 'id' | 'status' | 'part_paid'>;

export interface PackagePayLinkProps {
  /** The student and the packages (newest first) of the file. */
  data: {
    student: { id: string };
    subscriptions: readonly LinkablePackage[];
  };
  /** The guardian's chat the link text goes to; null without a phone. */
  phone: string | null;
  /** Hers: the server refuses a card link for another salesperson's student. */
  mine: boolean;
}
