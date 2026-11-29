import { errorMessage } from '@ab/core';
import { paymentLinkUrl } from '@ab/shared';
import { Injectable, Logger } from '@nestjs/common';
import { StripeClients, type StripeApi } from '@/modules/finance/stripe/gate/stripe-clients';
import { LinkDeps } from '@/modules/finance/stripe/links/link-deps';
import { LinkPackages } from '@/modules/finance/stripe/links/link-packages';
import type { LinkRow } from '@/modules/finance/stripe/links/payment-links.repo';
import { checkoutParams } from './checkout-params';
import { isPayableLink } from './payable-link';

interface Checkout {
  stripe: StripeApi;
  link: LinkRow & { subscription_id: string };
  now: Date;
  page: string;
}

/**
 * GET /pay/:token/checkout: where the payer's browser goes. An open link reuses its Checkout
 * Session while that is still open, else gets a new one (compare-and-set on the link: of two racing
 * clicks one session wins, the other is expired at once, so a link never has two payable sessions).
 * Anything else (paid, expired, cancelled, processing, unknown) goes back to the platform's page,
 * which says why. An open link whose package was paid another way (a bank transfer, in part or in
 * full) or cancelled is closed here (cancelled, its session expired): never a second payment of the
 * same package.
 */
@Injectable()
export class CheckoutService {
  private readonly log = new Logger(CheckoutService.name);

  constructor(
    private readonly deps: LinkDeps,
    private readonly clients: StripeClients,
    private readonly packages: LinkPackages,
  ) {}

  async target(token: string, now = new Date()): Promise<string> {
    const page = paymentLinkUrl(this.deps.views.payOrigin(), token);
    const link = await this.deps.links.byToken(token);
    if (!isPayableLink(link, now)) return page;
    // Keys missing or refused: the family sees the platform page, never a JSON error.
    const stripe = await this.clients.client().catch(() => null);
    if (!stripe) return page;
    return this.checkout({ stripe, link, now, page });
  }

  private async checkout(c: Checkout): Promise<string> {
    if (await this.packages.blocked(c.link.subscription_id)) return this.close(c);
    return (await this.reused(c)) ?? this.fresh(c);
  }

  /** The link's own open session; the page once it is complete (paid or pending: the webhook). */
  private async reused(c: Checkout): Promise<string | null> {
    const own = this.ownSession(c.link.stripe_session_id);
    if (!own) return null;
    const current = await c.stripe.checkout.sessions.retrieve(own);
    if (current.status === 'open' && current.url) return current.url;
    return current.status === 'complete' ? c.page : null;
  }

  /**
   * The link's session if this key's mode made it: a cs_test_ one under a live key (a link sent
   * before go live) or back is none, so the payer gets a new session, never a Stripe 404.
   */
  private ownSession(id: string | null): string | null {
    return id?.startsWith(this.clients.liveMode() ? 'cs_live_' : 'cs_test_') ? id : null;
  }

  /**
   * The package needs no payment any more: the link reads as cancelled from now on, its session
   * cannot be paid.
   */
  private async close(c: Checkout): Promise<string> {
    await this.deps.links.cancel(c.link.id);
    if (c.link.stripe_session_id) await this.expire(c.stripe, c.link.stripe_session_id);
    return c.page;
  }

  private async fresh(c: Checkout): Promise<string> {
    const created = await c.stripe.checkout.sessions.create(
      checkoutParams(c.link, { payOrigin: this.deps.views.payOrigin(), now: c.now }),
    );
    const change = { id: c.link.id, prev: c.link.stripe_session_id, session: created.id };
    if (await this.deps.links.setSession(change)) return created.url ?? c.page;
    await this.expire(c.stripe, created.id); // lost the race: the winner's session is the link's
    return this.winner(c);
  }

  private async winner(c: Checkout): Promise<string> {
    const winner = (await this.deps.links.get(c.link.id))?.stripe_session_id;
    if (!winner) return c.page;
    const session = await c.stripe.checkout.sessions.retrieve(winner);
    return session.status === 'open' && session.url ? session.url : c.page;
  }

  private async expire(stripe: StripeApi, id: string): Promise<void> {
    try {
      await stripe.checkout.sessions.expire(id);
    } catch (e) {
      this.log.warn(`checkout session not expired: ${errorMessage(e)}`);
    }
  }
}
