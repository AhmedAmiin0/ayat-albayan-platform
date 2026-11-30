import { originalOfLink, sarEquivalent, type SubscriptionView } from '@ab/money';
import { z } from 'zod';
import { isLinkCurrency, type OpenUnpaidPackage, type PaymentLinkCreate } from '@ab/shared';
import { Injectable } from '@nestjs/common';
import { LinkCharge } from '@/modules/finance/stripe/links/link-charge';
import { SubscriptionsService } from '@/modules/finance/subscriptions';
import { PaymentLinksRepo, type LinkRow } from '@/modules/finance/stripe/links/payment-links.repo';
import { existingPackageError, existingPackageProblem, isPayablePackage } from './existing-package';
import { assertLinkAmount } from './link-amount';
import { toLinkInsert, toOpenPackage } from './link-row';

const convertedSource = z.object({ converted_from: z.object({ currency: z.string() }) });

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
    const asked = restated(input, sub);
    assertLinkAmount(asked, { reference: sub.price, currency: sub.currency });
    const charged = await this.charged(sub, { input: asked, actorId: target.actorId });
    const { converted_from: converted } = charged.sub.price_source;
    const original = originalOfLink({ charged: charged.amount, converted, asked: input });
    const terms = {
      input: asked,
      amount: charged.amount,
      actorId: target.actorId,
      reference: charged.price,
      original,
    };
    return this.links.insert(
      toLinkInsert(charged.sub, { ...terms, priced: student?.priced ?? [] }),
    );
  }

  /**
   * The package as the card charges it: its own currency, or, when the account cannot charge it,
   * the package itself converted to SAR at the pegs (original kept in price_source), and the
   * agreed amount converted the same way and checked against the cap in SAR before the package
   * converts, so a refused amount never converts it. 400 currency_not_supported without a peg.
   */
  private async charged(
    sub: SubscriptionView,
    ask: { input: PaymentLinkCreate; actorId: string },
  ): Promise<{ sub: SubscriptionView; amount: number; price: number }> {
    const charge = await this.charge.forPackage(sub);
    if (!charge) return { sub, amount: ask.input.amount, price: sub.price };
    const asked = isLinkCurrency(sub.currency)
      ? sarEquivalent(ask.input.amount, sub.currency)
      : null;
    const amount = asked ?? charge.price;
    assertLinkAmount({ amount, currency: 'SAR' }, { reference: charge.price, currency: 'SAR' });
    const converted = await this.subs.chargeIn(sub.id, charge, ask.actorId);
    return { sub: converted, amount, price: converted.price };
  }
}

/**
 * A retry after the package was already converted to SAR: a body still in the original currency is
 * converted at the same pegs, as LinkCharge.agreed does for a new package; any other body as sent.
 */
function restated(input: PaymentLinkCreate, sub: SubscriptionView): PaymentLinkCreate {
  const from = convertedSource.safeParse(sub.price_source);
  const original = from.success ? from.data.converted_from.currency : null;
  const { currency } = input;
  const asked =
    isLinkCurrency(currency) && currency === original
      ? sarEquivalent(input.amount, currency)
      : null;
  return asked === null ? input : { ...input, amount: asked, currency: sub.currency };
}
