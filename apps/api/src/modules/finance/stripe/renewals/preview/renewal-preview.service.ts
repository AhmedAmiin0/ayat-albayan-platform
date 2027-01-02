import type { RenewalPreview, RenewalPreviewRow } from '@ab/shared';
import { Injectable } from '@nestjs/common';
import type { RenewalFacts } from '@/modules/finance/stripe/renewals/renewals.types';
import { RenewalTemplates } from '@/modules/finance/stripe/renewals/send';
import { RenewalFactsService } from '@/modules/finance/stripe/renewals/store';
import { FinishedPackagesRepo } from './finished-packages.repo';
import { PreviewRows } from './preview-rows';
import type { FinishedPackage } from './preview.types';

const WINDOW_MS = 30 * 24 * 60 * 60 * 1000;
const MOST = 50;

/** What an admin reads before the rule is switched on. It writes nothing. */
@Injectable()
export class RenewalPreviewService {
  constructor(
    private readonly packages: FinishedPackagesRepo,
    private readonly facts: RenewalFactsService,
    private readonly templates: RenewalTemplates,
    private readonly rows: PreviewRows,
  ) {}

  async preview(now = new Date()): Promise<RenewalPreview> {
    const since = new Date(now.getTime() - WINDOW_MS).toISOString();
    const [problems, { packages, total }] = await Promise.all([
      this.templates.ready(),
      this.packages.lately({ since, most: MOST }),
    ]);
    const changed_at = now.toISOString();
    const facts = await this.facts.of(
      packages.map(({ subscription_id }) => ({ subscription_id, link_id: null, changed_at })),
    );
    return { problems, rows: await this.list(packages, facts), total };
  }

  private async list(
    ended: readonly FinishedPackage[],
    facts: ReadonlyMap<string, RenewalFacts>,
  ): Promise<RenewalPreviewRow[]> {
    const out: RenewalPreviewRow[] = [];
    for (const one of ended) {
      const known = facts.get(one.subscription_id);
      // A price belongs to one student, so there is no batch of them; one at a time spares Stripe.
      if (known) out.push(await this.rows.of(one, known));
    }
    return out;
  }
}
