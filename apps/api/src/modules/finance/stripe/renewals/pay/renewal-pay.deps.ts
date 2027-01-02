import { Injectable } from '@nestjs/common';
import { LinkCancel } from '@/modules/finance/stripe/links/link-cancel';
import { PaymentLinksRepo } from '@/modules/finance/stripe/links/payment-links.repo';
import { RenewalNotices } from '@/modules/finance/stripe/renewals/send';

/** What «pay now» does when it does not go on (rule 2: at most 4 constructor parameters). */
@Injectable()
export class RenewalPayDeps {
  constructor(
    readonly links: PaymentLinksRepo,
    readonly cancels: LinkCancel,
    readonly notices: RenewalNotices,
  ) {}
}
