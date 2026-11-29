import {
  originalOfLink,
  sarEquivalent,
  type OriginalAmount,
  type SubscriptionView,
} from '@ab/money';
import { isLinkCurrency, type OpenUnpaidPackage, type PaymentLinkCreate } from '@ab/shared';
import { Injectable } from '@nestjs/common';
import { LinkCharge } from '@/modules/finance/stripe/links/link-charge';
import { SubscriptionsService } from '@/modules/finance/subscriptions';
import { PaymentLinksRepo, type LinkRow } from '@/modules/finance/stripe/links/payment-links.repo';
import { existingPackageError, existingPackageProblem, isPayablePackage } from './existing-package';
import { assertLinkAmount } from './link-amount';
import { toLinkInsert, toOpenPackage } from './link-row';

interface Charged {
  sub: SubscriptionView;
  amount: number;
  price: number;
  original: OriginalAmount | null;
}

interface Target {
  subscriptionId: string;
  actorId: string;
  now: Date;
}

/**
 * A link that pays the student's open unpaid package as it is (a package the subscribe form made):
 * no package is built, so RenewalStart never sees a twin of it, and the amount is checked against
 * the package's own price and currency.
 */
@Injectable()
export class LinkExisting {
  constructor(
    private readonly links: PaymentLinksRepo,
    private readonly subs: SubscriptionsService,
    private readonly charge: LinkCharge,
  ) {}

  /** The student's packages a link may pay, newest first. */
  async openPackages(studentId: string, now: Date): Promise<OpenUnpaidPackage[]> {
    const [unpaid, links] = await Promise.all([
      this.subs.unpaidOf([studentId]),
      this.links.forStudent(studentId),
    ]);
    return unpaid.filter(isPayablePackage({ studentId, links, now })).map(toOpenPackage);
  }

  async insert(input: PaymentLinkCreate, target: Target): Promise<LinkRow> {
    const { studentId } = input;
    const [sub, links, student] = await Promise.all([
      this.subs.get(target.subscriptionId),
      this.links.forStudent(studentId),
      this.links.student(studentId),
    ]);
    const problem = existingPackageProblem(sub, { studentId, links, now: target.now });
    if (problem) throw existingPackageError(problem);
    assertLinkAmount(input, { reference: sub.price, currency: sub.currency });
    const charged = await this.charged(sub, { input, actorId: target.actorId });
    const terms = {
      input,
      amount: charged.amount,
      actorId: target.actorId,
      reference: charged.price,
      original: charged.original,
    };
    return this.links.insert(
      toLinkInsert(charged.sub, { ...terms, priced: student?.priced ?? [] }),
    );
  }

  /**
   * The package as the card charges it: its own currency, or, when the account cannot charge it,
   * the package itself converted to SAR at the pegs (original kept in price_source), and the
   * agreed amount converted the same way. 400 currency_not_supported without a peg.
   */
  private async charged(
    sub: SubscriptionView,
    ask: { input: PaymentLinkCreate; actorId: string },
  ): Promise<Charged> {
    const charge = await this.charge.forPackage(sub);
    if (!charge) return { sub, amount: ask.input.amount, price: sub.price, original: null };
    const converted = await this.subs.chargeIn(sub.id, charge, ask.actorId);
    const asked = isLinkCurrency(sub.currency)
      ? sarEquivalent(ask.input.amount, sub.currency)
      : null;
    const amount = asked ?? charge.price;
    const original = originalOfLink({
      charged: amount,
      converted: charge.price_source.converted_from,
      asked: ask.input,
    });
    return { sub: converted, amount, price: converted.price, original };
  }
}
