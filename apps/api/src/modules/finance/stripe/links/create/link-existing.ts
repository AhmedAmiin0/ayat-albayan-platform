import { isLinkCurrency, type OpenUnpaidPackage, type PaymentLinkCreate } from '@ab/shared';
import { Injectable } from '@nestjs/common';
import { badRequest } from '@/common/http/errors';
import { StripeCurrencies } from '@/modules/finance/stripe/gate';
import { SubscriptionsService } from '@/modules/finance/subscriptions';
import { PaymentLinksRepo, type LinkRow } from '@/modules/finance/stripe/links/payment-links.repo';
import { existingPackageError, existingPackageProblem, isPayablePackage } from './existing-package';
import { assertLinkAmount } from './link-amount';
import { toLinkInsert, toOpenPackage } from './link-row';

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
    private readonly currencies: StripeCurrencies,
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
    await this.assertChargeable(sub.currency);
    const terms = { input, amount: input.amount, actorId: target.actorId, reference: sub.price };
    return this.links.insert(toLinkInsert(sub, { ...terms, priced: student?.priced ?? [] }));
  }

  /**
   * The package already holds its price in its own currency, so a currency the account cannot
   * charge is refused (the bank transfer path), never converted to SAR as a new package is.
   */
  private async assertChargeable(currency: string): Promise<void> {
    const chargeable = isLinkCurrency(currency) && (await this.currencies.canCharge(currency));
    if (!chargeable) throw badRequest('currency_not_supported', { currency });
  }
}
