import { Injectable } from '@nestjs/common';
import { AuditService } from '@/common/audit/audit.service';
import { SalesMoneyScope, SalesTeacherAssign } from '@/modules/sales/sales-money';
import { LinkCharge } from './link-charge';
import { LinkPackages } from './link-packages';
import { LinkViews } from './link-views';
import { PaymentLinksRepo } from './payment-links.repo';

/** What every payment-link service needs (rule 2: at most 3 constructor parameters). */
@Injectable()
export class LinkDeps {
  constructor(
    readonly links: PaymentLinksRepo,
    readonly audit: AuditService,
    readonly views: LinkViews,
  ) {}
}

/** The subscribe step's teacher: own student only (the bank path's scope), then assigned. */
@Injectable()
export class LinkSalesDeps {
  constructor(
    readonly scope: SalesMoneyScope,
    readonly teachers: SalesTeacherAssign,
  ) {}
}

/** LinkCreate's own: the charge-currency quote, the release of earlier unused link packages and the sales scope of the teacher. */
@Injectable()
export class LinkCreateDeps {
  constructor(
    readonly charge: LinkCharge,
    readonly packages: LinkPackages,
    readonly sales: LinkSalesDeps,
  ) {}
}
