import { effectiveLinkStatus, paymentLinkUrl } from '@ab/shared';
import { Injectable, Logger } from '@nestjs/common';
import { StripeClients, type StripeApi } from '@/modules/finance/stripe/gate/stripe-clients';
import { LinkDeps } from '@/modules/finance/stripe/links/link-deps';
import { LinkPackages } from '@/modules/finance/stripe/links/link-packages';
import { statusOf } from '@/modules/finance/stripe/links/payment-links.mapper';
import type { LinkRow } from '@/modules/finance/stripe/links/payment-links.repo';
import { RenewalPackage } from '@/modules/finance/stripe/renewals';
import { checkoutParams } from './checkout-params';

/** One press on «pay now». */
interface Payer {
  stripe: StripeApi;
  link: LinkRow;
  now: Date;
  /** The platform's own page of the link. */
  page: string;
}

/**
 * GET /pay/:token/checkout: where the payer's browser goes. An open link reuses its Checkout Session while
 * that is still open, else gets a new one (compare-and-set on the link: of two racing clicks one session
 * wins, the other is expired at once, so a link never has two payable sessions). Anything else (paid,
 * expired, cancelled, processing, unknown) goes back to the platform's page, which says why. An open link
 * whose package was paid another way (a bank transfer, in part or in full) or cancelled is closed here
 * (cancelled, its session expired): never a second payment of the same package.
 * Every press on the link of a finished package asks whether the renewal is still wanted; the
 * first one makes its package (RenewalPackage).
 */
@Injectable()
export class CheckoutService {
  private readonly log = new Logger(CheckoutService.name);

  constructor(
    private readonly deps: LinkDeps,
    private readonly clients: StripeClients,
    private readonly packages: LinkPackages,
    private readonly renewals: RenewalPackage,
  ) {}

  async target(token: string, now = new Date()): Promise<string> {
    const page = paymentLinkUrl(this.deps.views.payOrigin(), token);
    const link = await this.deps.links.byToken(token);
    if (!link || link.processing) return page;
    if (effectiveLinkStatus({ status: statusOf(link), expires_at: link.expires_at }, now) !== 'open') return page;
    const stripe = await this.clients.client().catch(() => null);
    if (!stripe) return page; // keys missing or refused: the family sees the platform page, never a JSON error
    const payable = await this.renewals.ready(link, now);
    if (!payable?.subscription_id) return page;
    return this.opened({ stripe, link: payable, now, page }, payable.subscription_id);
  }

  /** The address the payer goes to for a link with its package. */
  private async opened(c: Payer, subscriptionId: string): Promise<string> {
    const { stripe, link, page } = c;
    if (await this.packages.blocked(subscriptionId)) return this.close(c);
    const own = this.ownSession(link.stripe_session_id);
    if (own) {
      const current = await stripe.checkout.sessions.retrieve(own);
      if (current.status === 'open' && current.url) return current.url;
      if (current.status === 'complete') return page; // paid or pending: the webhook decides
    }
    return this.fresh(c);
  }

  /**
   * The link's session if this key's mode made it: a cs_test_ one under a live key (a link sent
   * before go live) or back is none, so the payer gets a new session, never a Stripe 404.
   */
  private ownSession(id: string | null): string | null {
    return id?.startsWith(this.clients.liveMode() ? 'cs_live_' : 'cs_test_') ? id : null;
  }

  /** The package needs no payment any more: the link reads as cancelled from now on, its session cannot be paid. */
  private async close(c: Payer): Promise<string> {
    await this.deps.links.cancel(c.link.id);
    if (c.link.stripe_session_id) await this.expire(c.stripe, c.link.stripe_session_id);
    return c.page;
  }

  private async fresh(c: Payer): Promise<string> {
    const created = await c.stripe.checkout.sessions.create(
      checkoutParams(c.link, { payOrigin: this.deps.views.payOrigin(), now: c.now }),
    );
    if (
      await this.deps.links.setSession({
        id: c.link.id,
        prev: c.link.stripe_session_id,
        session: created.id,
      })
    )
      return this.entered(c, created);
    await this.expire(c.stripe, created.id); // lost the race: the winner's session is the link's
    const current = await this.deps.links.get(c.link.id);
    const winner = current && statusOf(current) === 'open' ? current.stripe_session_id : null;
    if (!winner) return c.page;
    const session = await c.stripe.checkout.sessions.retrieve(winner);
    return session.status === 'open' && session.url ? session.url : c.page;
  }

  /** A link cancelled while its page was being made is never paid: that page is closed again. */
  private async entered(c: Payer, made: { id: string; url: string | null }): Promise<string> {
    const current = await this.deps.links.get(c.link.id);
    if (current && statusOf(current) === 'open') return made.url ?? c.page;
    await this.expire(c.stripe, made.id);
    return c.page;
  }

  private async expire(stripe: StripeApi, id: string): Promise<void> {
    try {
      await stripe.checkout.sessions.expire(id);
    } catch (e) {
      this.log.warn(`checkout session not expired: ${e instanceof Error ? e.message : String(e)}`);
    }
  }
}
