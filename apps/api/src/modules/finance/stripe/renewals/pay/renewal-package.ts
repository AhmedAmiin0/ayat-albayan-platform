import type { StudentStatus } from '@ab/catalog';
import { Injectable, Logger } from '@nestjs/common';
import { statusOf } from '@/modules/finance/stripe/links/payment-links.mapper';
import type { LinkRow } from '@/modules/finance/stripe/links/payment-links.repo';
import type { RenewalFacts } from '@/modules/finance/stripe/renewals/renewals.types';
import { RenewalFactsService, RenewalsRepo } from '@/modules/finance/stripe/renewals/store';
import { RenewalBuild } from './renewal-build';
import { RenewalPayDeps } from './renewal-pay.deps';

const RENEWS: ReadonlySet<StudentStatus> = new Set(['active', 'pending_renewal', 'expired']);

/** Not renewed another way, not on a pause and not gone. */
const stillWanted = ({ after, paused, student }: RenewalFacts): boolean =>
  after.length === 0 && !paused && RENEWS.has(student.status);

/** Any other link has its package from the start: one without can never be paid. */
const withPackage = (link: LinkRow): LinkRow | null => (link.subscription_id ? link : null);

/** What a press on «pay now» may open: a renewal link gets its package here (docs/30 §6). */
@Injectable()
export class RenewalPackage {
  private readonly log = new Logger(RenewalPackage.name);

  constructor(
    private readonly rows: RenewalsRepo,
    private readonly facts: RenewalFactsService,
    private readonly build: RenewalBuild,
    private readonly deps: RenewalPayDeps,
  ) {}

  /**
   * The link with its package, or null: the payer goes back to the page. An error is null too:
   * the family may press again, and what was built is found by the link's request id.
   */
  async ready(link: LinkRow, now: Date): Promise<LinkRow | null> {
    try {
      return await this.payable(link, now);
    } catch (e) {
      const why = e instanceof Error ? e.message : String(e);
      this.log.error(`renewal link ${link.id} not ready to be paid: ${why}`);
      return null;
    }
  }

  private async payable(link: LinkRow, now: Date): Promise<LinkRow | null> {
    const row = await this.rows.byLink(link.id);
    if (!row) return withPackage(link);
    const facts = (await this.facts.of([row])).get(row.subscription_id);
    if (!facts) throw new Error('its finished package was not read');
    if (!stillWanted(facts)) return this.end(link);
    const { finished } = facts;
    const made = facts.own ?? (await this.build.of({ link, finished, now }));
    if (made) return this.attached(link, made.id);
    await this.deps.notices.tell(row, facts, 'pay_failed');
    return null;
  }

  /**
   * The link is read again whoever attached the package: a second press and the job do it too.
   * Cancelled meanwhile, it is ended once more, now with the package.
   */
  private async attached(link: LinkRow, packageId: string): Promise<LinkRow | null> {
    await this.rows.attach(link.id, packageId);
    const current = await this.deps.links.get(link.id);
    const sold = current?.subscription_id === packageId && statusOf(current) === 'open';
    return sold ? current : this.end(link);
  }

  private async end(link: LinkRow): Promise<null> {
    await this.deps.cancels.close(link.id, link.created_by);
    return null;
  }
}
