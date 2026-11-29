import {
  chargePackage,
  chargeQuote,
  sarEquivalent,
  type ChargeQuote,
  type CurrencyIso,
  type PackageCharge,
} from '@ab/money';
import { isLinkCurrency, type PaymentLinkCreate, type PaymentLinkQuote } from '@ab/shared';
import { Injectable } from '@nestjs/common';
import { badRequest } from '@/common/http/errors';
import { StripeCurrencies } from '@/modules/finance/stripe/gate';
import { assertSalesDiscount } from '@/modules/sales/sales-money';
import { SubscriptionCreator } from '@/modules/finance/subscriptions';

/**
 * The quote of a card link, in the currency the card is charged in. The academy's Stripe account
 * cannot charge every catalog currency (a US account has no OMR), so such a package is quoted,
 * stored and charged in SAR at fixed pegs (@ab/money chargeQuote); the original quote stays in
 * price_source. Bank-transfer packages never come through here.
 */
@Injectable()
export class LinkCharge {
  constructor(
    private readonly creator: SubscriptionCreator,
    private readonly currencies: StripeCurrencies,
  ) {}

  /** 400 currency_not_supported for a currency a link cannot carry or that has no peg to SAR. */
  async quote(input: PaymentLinkQuote): Promise<ChargeQuote> {
    assertSalesDiscount(input.pricing);
    const quote = await this.creator.quote(input);
    const refused = badRequest('currency_not_supported', { currency: quote.currency });
    if (!isLinkCurrency(quote.currency)) throw refused;
    if (await this.currencies.canCharge(quote.currency)) return quote;
    const converted = chargeQuote(quote);
    if (!converted) throw refused;
    return converted;
  }

  /**
   * The agreed amount in the charge currency: as sent, or, from a sheet still open on the
   * original currency, converted at the same pegs. Any other currency is 400 currency_mismatch.
   */
  agreed(input: Pick<PaymentLinkCreate, 'amount' | 'currency'>, quote: ChargeQuote): number {
    const original = quote.converted_from?.currency;
    if (input.currency === quote.currency) return input.amount;
    if (original && input.currency === original) return this.converted(input.amount, original);
    throw badRequest('currency_mismatch', { currency: quote.currency });
  }

  /**
   * An existing package's charge: null when the card charges it in its own currency, else its price
   * in SAR at the same pegs (the original stays in price_source). 400 currency_not_supported.
   */
  async forPackage(pkg: {
    price: number;
    currency: string;
    price_source: Record<string, unknown>;
  }): Promise<PackageCharge | null> {
    const refused = badRequest('currency_not_supported', { currency: pkg.currency });
    if (!isLinkCurrency(pkg.currency)) throw refused;
    if (await this.currencies.canCharge(pkg.currency)) return null;
    const converted = chargePackage(pkg);
    if (!converted) throw refused;
    return converted;
  }

  private converted(amount: number, from: CurrencyIso): number {
    return sarEquivalent(amount, from) ?? amount;
  }
}
