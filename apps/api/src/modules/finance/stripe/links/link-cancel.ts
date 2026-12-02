import type { PaymentLinkView } from '@ab/shared';
import { HttpException, HttpStatus, Injectable, Logger } from '@nestjs/common';
import type Stripe from 'stripe';
import type { AuthUser } from '@/common/auth/verify-token';
import { conflict, notFound } from '@/common/http/errors';
import { StripeClients, type StripeApi } from '@/modules/finance/stripe/gate/stripe-clients';
import { LinkDeps } from './link-deps';
import { LinkPackages } from './link-packages';
import type { LinkRow } from './payment-links.repo';
import { isAdmin } from '@/common/auth/roles';

interface Found {
  api: StripeApi;
  id: string;
  status: Stripe.Checkout.Session['status'];
}

interface Released {
  found: Found | null;
  same: boolean;
  userId: string;
}

const mayManage = (link: LinkRow, user: AuthUser): boolean =>
  isAdmin(user) || link.created_by === user.id;

/** Asks Stripe first (502 if unsure); a payment under way never loses its package. */
@Injectable()
export class LinkCancel {
  private readonly log = new Logger(LinkCancel.name);

  constructor(
    private readonly deps: LinkDeps,
    private readonly packages: LinkPackages,
    private readonly clients: StripeClients,
  ) {}

  async cancel(id: string, user: AuthUser): Promise<PaymentLinkView> {
    const link = await this.owned(id, user);
    if (link.processing) throw conflict('link_processing');
    const found = await this.sessionOf(link.stripe_session_id);
    const row = await this.deps.links.cancel(id);
    if (!row) throw conflict('link_not_open');
    await this.deps.audit.record({
      actorId: user.id,
      entity: 'payment_links',
      entityId: id,
      action: 'cancel',
    });
    const same = row.stripe_session_id === link.stripe_session_id;
    await this.release(row, { found, same, userId: user.id });
    return this.deps.views.one(row);
  }

  /** Someone else's link answers 404, as if it did not exist. */
  private async owned(id: string, user: AuthUser): Promise<LinkRow> {
    const link = await this.deps.links.get(id);
    if (!link || !mayManage(link, user)) throw notFound('link_not_found');
    return link;
  }

  private sessionOf(sessionId: string | null): Promise<Found | null> {
    return sessionId ? this.session(sessionId) : Promise.resolve(null);
  }

  /** The package goes back only when the cancelled session is the one read and it is closed. */
  private async release(row: LinkRow, at: Released): Promise<void> {
    if (!row.subscription_id || !at.same || !(await this.closed(at.found))) return;
    await this.packages.release(
      { subscriptionId: row.subscription_id, requestId: row.client_request_id },
      at.userId,
    );
  }

  /**
   * Stripe's word on the session before anything changes (503 when the keys are missing or live).
   */
  private async session(id: string): Promise<Found> {
    const api = await this.clients.client();
    try {
      return { api, id, status: (await api.checkout.sessions.retrieve(id)).status };
    } catch (e) {
      this.log.warn(
        `payment link session not read, link kept open: ${e instanceof Error ? e.message : String(e)}`,
      );
      throw new HttpException(
        { code: 'stripe_unavailable', message: 'stripe_unavailable' },
        HttpStatus.BAD_GATEWAY,
      );
    }
  }

  /** true once the session can no longer be paid: none, expired before, or expired now. */
  private async closed(found: Found | null): Promise<boolean> {
    if (!found || found.status === 'expired') return true;
    if (found.status !== 'open') return false; // complete: the webhook records the payment on the package
    try {
      await found.api.checkout.sessions.expire(found.id);
      return true;
    } catch (e) {
      this.log.warn(
        `payment link session not expired, package kept: ${e instanceof Error ? e.message : String(e)}`,
      );
      return false;
    }
  }
}
