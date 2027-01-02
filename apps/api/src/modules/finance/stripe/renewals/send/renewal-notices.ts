import type { RenewalWhy } from '@ab/shared';
import { Injectable } from '@nestjs/common';
import type { RenewalFacts, RenewalRow } from '@/modules/finance/stripe/renewals/renewals.types';

/** Tells the assistant who owns the student, at most once per reason. */
@Injectable()
export class RenewalNotices {
  tell(_row: RenewalRow, _facts: RenewalFacts, _why: RenewalWhy): Promise<void> {
    throw new Error('RenewalNotices is not built');
  }
}
