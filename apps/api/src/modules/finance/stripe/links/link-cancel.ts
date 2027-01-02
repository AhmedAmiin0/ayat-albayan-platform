import type { PaymentLinkView } from '@ab/shared';
import { HttpException, HttpStatus, Injectable, Logger } from '@nestjs/common';
import type Stripe from 'stripe';
import type { AuthUser } from '@/common/auth/verify-token';
import { conflict, notFound } from '@/common/http/errors';
import { StripeClients, type StripeApi } from '@/modules/finance/stripe/gate/stripe-clients';
import { AutomaticLinks } from './automatic';
import { LinkDeps } from './link-deps';
import { LinkPackages } from './link-packages';
import { statusOf } from './payment-links.mapper';
import type { LinkRow } from './payment-links.repo';
import { isAdmin } from '@/common/auth/roles';

type Found = { api: StripeApi; id: string; status: Stripe.Checkout.Session['status'] };

/** Asks Stripe first (502 if unsure); a payment under way never loses its package. */
@Injectable()
export class LinkCancel {
  private readonly log = new Logger(LinkCancel.name);

  constructor(
    private readonly deps: LinkDeps,
    private readonly packages: LinkPackages,
    private readonly clients: StripeClients,
    private readonly automatic: AutomaticLinks,
  ) {}

  async cancel(id: string, user: AuthUser): Promise<PaymentLinkView> {
    const link = await this.deps.links.get(id);
    if (!link || !(await this.mayCancel(link, user))) throw notFound('link_not_found');
    if (link.processing) throw conflict('link_processing');
    const found = link.stripe_session_id ? await this.session(link.stripe_session_id) : null;
    const row = await this.deps.links.cancel(id);
    if (!row) throw conflict('link_not_open');
    await this.deps.audit.record({ actorId: user.id, entity: 'payment_links', entityId: id, action: 'cancel' });
    const same = row.stripe_session_id === link.stripe_session_id;
    if (row.subscription_id && same && (await this.closed(found)))
      await this.packages.release(
        { subscriptionId: row.subscription_id, requestId: row.client_request_id },
        user.id,
      );
    return this.deps.views.one(row);
  }

  /**
   * Ends a link the platform made by itself and answers what is left of it; neither the link's
   * state nor Stripe makes it throw. busy: a payment is under way, or Stripe cannot be reached.
   */
  async close(linkId: string, actorId: string): Promise<'ended' | 'package_stays' | 'busy'> {
    const first = await this.end(linkId, actorId);
    return first ?? (await this.end(linkId, actorId)) ?? 'busy';
  }

  /** null: the link's status or its session changed between the read and the write. */
  private async end(linkId: string, actorId: string) {
    const link = await this.deps.links.get(linkId);
    if (!link) return 'ended';
    if (!(await this.unpayable(link))) return 'busy';
    if (!(await this.cancelled(link))) return null;
    const stays = await this.packages.releaseOwn(link.client_request_id, actorId);
    return stays ? 'package_stays' : 'ended';
  }

  /** Nobody can pay the link's page at Stripe any more, and no payment is on its way. */
  private async unpayable(link: LinkRow): Promise<boolean> {
    if (statusOf(link) === 'paid' || link.processing) return false;
    const page = await this.page(link);
    if (!page) return false;
    // A paid page is waited for only while a package is open for its money: one the platform
    // refused (the package was paid another way) would hold the link for ever.
    if (page.found?.status === 'complete')
      return !(await this.packages.standing(link.client_request_id));
    return this.closed(page.found);
  }

  /** The link's page at Stripe (`found` null without one); null when Stripe cannot be asked. */
  private async page(link: LinkRow): Promise<{ found: Found | null } | null> {
    if (!link.stripe_session_id) return { found: null };
    return this.session(link.stripe_session_id).then(
      (found) => ({ found }),
      () => null,
    );
  }

  /** The link reads as cancelled, and still with the session that was just closed. */
  private async cancelled(link: LinkRow): Promise<boolean> {
    if (statusOf(link) !== 'open') return true;
    const row = await this.deps.links.cancel(link.id);
    if (!row) return false;
    const act = { entity: 'payment_links', entityId: link.id, action: 'cancel' };
    await this.deps.audit.record({ actorId: null, ...act });
    return row.stripe_session_id === link.stripe_session_id;
  }

  private async mayCancel(link: LinkRow, user: AuthUser): Promise<boolean> {
    return isAdmin(user) || link.created_by === user.id || this.automatic.mayHandle(link, user);
  }

  /** Stripe's word on the session before anything changes (503 when the keys are missing or live). */
  private async session(id: string): Promise<Found> {
    const api = await this.clients.client();
    try {
      return { api, id, status: (await api.checkout.sessions.retrieve(id)).status };
    } catch (e) {
      this.log.warn(`payment link session not read, link kept open: ${e instanceof Error ? e.message : String(e)}`);
      throw new HttpException({ code: 'stripe_unavailable', message: 'stripe_unavailable' }, HttpStatus.BAD_GATEWAY);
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
      this.log.warn(`payment link session not expired, package kept: ${e instanceof Error ? e.message : String(e)}`);
      return false;
    }
  }
}
