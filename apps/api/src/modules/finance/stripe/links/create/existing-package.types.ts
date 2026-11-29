import type { SubscriptionView } from '@ab/money';
import type { z } from 'zod';
import type { LinkRow } from '@/modules/finance/stripe/links/payment-links.repo';
import type { existingProblemSchema } from './existing-package.schemas';

export type ExistingProblem = z.infer<typeof existingProblemSchema>;

/** What the checks read of the package. */
export type PackageState = Pick<SubscriptionView, 'id' | 'status' | 'paid'> & {
  student: Pick<SubscriptionView['student'], 'id'>;
};

/** The student's links and the server's now. */
export interface ExistingContext {
  studentId: string;
  links: readonly Pick<LinkRow, 'subscription_id' | 'status' | 'expires_at' | 'processing'>[];
  now: Date;
}
