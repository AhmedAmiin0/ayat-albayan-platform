import { Injectable } from '@nestjs/common';
import type { LinkRow } from '@/modules/finance/stripe/links/payment-links.repo';

/** The package of a renewal link, built when the family presses «pay now». */
@Injectable()
export class RenewalPackage {
  /** The link with its package, or null: the payer goes back to the page. */
  ready(_link: LinkRow, _now: Date): Promise<LinkRow | null> {
    throw new Error('RenewalPackage is not built');
  }
}
