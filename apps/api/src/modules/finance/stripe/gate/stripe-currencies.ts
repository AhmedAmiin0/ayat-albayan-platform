import { CHARGE_FALLBACK_UNSUPPORTED, type CurrencyIso } from '@ab/money';
import { Injectable } from '@nestjs/common';
import { z } from 'zod';
import { StripeClients } from './stripe-clients';

const DAY_MS = 86_400_000;
/** A failed read is not kept for a day: the next quote after this tries Stripe again. */
const RETRY_MS = 10 * 60_000;

const accountSchema = z.object({ country: z.string().min(2) });
const countrySpecSchema = z.object({ supported_payment_currencies: z.array(z.string()) });

interface Known {
  /** Lower-case ISO codes the account's country can charge; null = unreadable, use the fallback. */
  supported: ReadonlySet<string> | null;
  until: number;
}

/**
 * Which currencies the platform's Stripe account can charge, read from the country spec of the
 * account's own country (a US account cannot charge OMR). Kept in memory for a day; when Stripe
 * cannot be read, the static CHARGE_FALLBACK_UNSUPPORTED set decides.
 */
@Injectable()
export class StripeCurrencies {
  private known: Known | null = null;

  constructor(private readonly clients: StripeClients) {}

  async canCharge(currency: CurrencyIso, now = Date.now()): Promise<boolean> {
    const supported = await this.supported(now);
    if (!supported) return !CHARGE_FALLBACK_UNSUPPORTED.has(currency);
    return supported.has(currency.toLowerCase());
  }

  private async supported(now: number): Promise<ReadonlySet<string> | null> {
    if (this.known && now < this.known.until) return this.known.supported;
    const supported = await this.read();
    this.known = { supported, until: now + (supported ? DAY_MS : RETRY_MS) };
    return supported;
  }

  private async read(): Promise<ReadonlySet<string> | null> {
    try {
      const api = await this.clients.client();
      const account = accountSchema.parse(await api.accounts.retrieveCurrent());
      const spec = countrySpecSchema.parse(await api.countrySpecs.retrieve(account.country));
      return new Set(spec.supported_payment_currencies.map((c) => c.toLowerCase()));
    } catch {
      return null;
    }
  }
}
