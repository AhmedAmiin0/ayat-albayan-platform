import { toCents } from '@ab/core';
import type { ChargeQuote } from '@ab/money';
import { Injectable } from '@nestjs/common';
import { AuditService } from '@/common/audit/audit.service';
import { newLinkToken, uuidFor } from '@/modules/finance/stripe/links/link-ids';
import { statusOf } from '@/modules/finance/stripe/links/payment-links.mapper';
import { type LinkRow, PaymentLinksRepo } from '@/modules/finance/stripe/links/payment-links.repo';
import type { RenewalFacts, RenewalRow } from '@/modules/finance/stripe/renewals/renewals.types';
import { RenewalsRepo } from '@/modules/finance/stripe/renewals/store';

const LINK_DAYS = 7;
const DAY_MS = 86_400_000;

/** When a link sent now ends. */
export const linkEnd = (now: Date): Date => new Date(now.getTime() + LINK_DAYS * DAY_MS);

type NewLink = Parameters<PaymentLinksRepo['insert']>[0];

interface Terms {
  facts: RenewalFacts;
  quote: ChargeQuote;
  maker: string;
  requestId: string;
}

/** No package yet: «pay now» builds it, so a link nobody opens leaves no debt. */
const linkOf = ({ facts, quote, ...terms }: Terms): NewLink => ({
  token: newLinkToken(),
  student_id: facts.student.id,
  subscription_id: null,
  kind: 'renewal',
  package: facts.finished.package,
  lessons: quote.lessons,
  duration: quote.duration,
  amount: quote.afterDiscount,
  reference_price: quote.afterDiscount,
  currency: quote.currency,
  original_amount: quote.converted_from?.quote.afterDiscount ?? null,
  original_currency: quote.converted_from?.currency ?? null,
  created_by: terms.maker,
  client_request_id: terms.requestId,
  expires_at: linkEnd(new Date()).toISOString(),
});

const sells = (link: LinkRow, { facts, quote }: Pick<Terms, 'facts' | 'quote'>): boolean =>
  link.student_id === facts.student.id &&
  link.currency === quote.currency &&
  toCents(link.amount) === toCents(quote.afterDiscount) &&
  link.lessons === quote.lessons &&
  link.duration === quote.duration;

/** The one payment link of a finished package, however often its run is repeated. */
@Injectable()
export class RenewalLinks {
  constructor(
    private readonly links: PaymentLinksRepo,
    private readonly rows: RenewalsRepo,
    private readonly audit: AuditService,
  ) {}

  /**
   * The link made before for this package, else a new one. null when the one that stands asks for
   * something else than the message would say.
   */
  async of(facts: RenewalFacts, quote: ChargeQuote): Promise<LinkRow | null> {
    const requestId = uuidFor(`renewal:${facts.finished.id}`);
    const made = await this.links.byRequest(requestId);
    const link = made ?? (await this.make({ facts, quote, requestId }));
    return sells(link, { facts, quote }) ? link : null;
  }

  /** The row's link while nobody ended it. Its days may be over: an answer starts them again. */
  async standing(row: RenewalRow): Promise<LinkRow | null> {
    const link = row.link_id ? await this.links.get(row.link_id) : null;
    return link && statusOf(link) === 'open' ? link : null;
  }

  private async make(terms: Omit<Terms, 'maker'>): Promise<LinkRow> {
    const maker = await this.rows.maker(terms.facts.student.id);
    if (!maker) throw new Error('a renewal link has no maker: no enabled admin');
    const row = linkOf({ ...terms, maker });
    const link = await this.links.insert(row).catch((e: unknown) => this.madeMeanwhile(row, e));
    if (link.token === row.token) await this.record(link);
    return link;
  }

  /** Another run's link, made between our read and our write: client_request_id is unique. */
  private async madeMeanwhile(row: NewLink, e: unknown): Promise<LinkRow> {
    const other = await this.links.byRequest(row.client_request_id);
    if (!other) throw e;
    return other;
  }

  private async record(link: LinkRow): Promise<void> {
    const { student_id, kind, amount, reference_price, currency } = link;
    const after = { student_id, kind, amount, reference_price, currency };
    const act = { entity: 'payment_links', entityId: link.id, action: 'create' };
    await this.audit.record({ actorId: null, ...act, after });
  }
}
