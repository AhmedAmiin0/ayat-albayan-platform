import { Injectable } from '@nestjs/common';
import type { RenewalFacts, RenewalRow } from '@/modules/finance/stripe/renewals/renewals.types';

/** What is known about finished packages, read in batches. */
@Injectable()
export class RenewalFactsService {
  /** By the id of the finished package; one that cannot be read is left out. */
  of(
    _rows: readonly Pick<RenewalRow, 'subscription_id' | 'link_id' | 'changed_at'>[],
  ): Promise<Map<string, RenewalFacts>> {
    throw new Error('RenewalFactsService is not built');
  }
}
