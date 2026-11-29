import { HttpException, HttpStatus, Inject, Injectable } from '@nestjs/common';
import Stripe from 'stripe';
import { loadEnv } from '@/config/env/env';
import { stripeKeyIsLive } from '@/config/env/env.stripe';

/** The API version this integration is written and tested against (stripe-node 23.x). */
const STRIPE_API_VERSION = '2026-09-30.endive';

/** The part of the SDK we call: Checkout Sessions, Refunds (read), webhooks, the account's country spec. */
export type StripeApi = Pick<Stripe, 'accounts' | 'checkout' | 'countrySpecs' | 'refunds' | 'webhooks'>;
type StripeFactory = (key: string) => StripeApi;
export const STRIPE_FACTORY = Symbol('STRIPE_FACTORY');

/** Per attempt, with the SDK's retries; its default of 80 s let a hung call hold the request. */
const STRIPE_TIMEOUT_MS = 15_000;

/** One client per key (never the global key): the SDK's own retries, the pinned API version. */
export const stripeFactory: StripeFactory = (key) =>
  new Stripe(key, {
    apiVersion: STRIPE_API_VERSION,
    maxNetworkRetries: 2,
    timeout: STRIPE_TIMEOUT_MS,
  });

const notConfigured = () =>
  new HttpException({ code: 'stripe_not_configured', message: 'stripe_not_configured' }, HttpStatus.SERVICE_UNAVAILABLE);

/** Keys read per call from integrations; live keys need FEATURE_STRIPE=live; never logged. */
@Injectable()
export class StripeClients {
  private cached: { key: string; api: StripeApi } | null = null;

  constructor(@Inject(STRIPE_FACTORY) private readonly factory: StripeFactory) {}

  client(): Promise<StripeApi> {
    const key = loadEnv().STRIPE_API_KEY;
    if (!key) return Promise.reject(notConfigured());
    this.cached = this.cached?.key === key ? this.cached : { key, api: this.factory(key) };
    return Promise.resolve(this.cached.api);
  }

  /** The saved key is a live one (the webhook processes only events of the key's own mode). */
  liveMode(): boolean {
    return stripeKeyIsLive(loadEnv());
  }

  webhookSecret(): Promise<string> {
    const secret = loadEnv().STRIPE_WEBHOOK_SECRET;
    return secret ? Promise.resolve(secret) : Promise.reject(notConfigured());
  }
}
