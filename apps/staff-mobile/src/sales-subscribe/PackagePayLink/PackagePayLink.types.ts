import type { SalesStudentSubscription } from '@ab/shared';

export interface PackagePayLinkProps {
  /** The student and the packages (newest first) of the file. */
  data: {
    student: { id: string };
    subscriptions: readonly SalesStudentSubscription[];
  };
  /** The guardian's chat the link text goes to; null without a phone. */
  phone: string | null;
  /** Hers: the server refuses a card link for another salesperson's student. */
  mine: boolean;
}
