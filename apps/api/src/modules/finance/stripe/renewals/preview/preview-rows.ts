import type { RenewalPreviewRow } from '@ab/shared';
import { Injectable, Logger } from '@nestjs/common';
import { priceVerdict, verdictOf } from '@/modules/finance/stripe/renewals/plan';
import type { RenewalFacts } from '@/modules/finance/stripe/renewals/renewals.types';
import { RenewalQuotes, RenewalTexts } from '@/modules/finance/stripe/renewals/send';
import { previewRow, sampleUrl } from './preview-row';
import type { FinishedPackage, Judged } from './preview.types';

/** Judges a finished package as the job does, and words it for the list. */
@Injectable()
export class PreviewRows {
  private readonly log = new Logger(PreviewRows.name);

  constructor(
    private readonly quotes: RenewalQuotes,
    private readonly texts: RenewalTexts,
  ) {}

  async of(ended: FinishedPackage, facts: RenewalFacts): Promise<RenewalPreviewRow> {
    const judged = await this.judge(facts);
    return previewRow(ended, judged, await this.text(judged));
  }

  private async judge(facts: RenewalFacts): Promise<Judged> {
    const verdict = verdictOf(facts);
    if (verdict !== 'send') return { facts, verdict, quote: null };
    try {
      const quote = await this.quotes.of(facts.finished);
      return { facts, verdict: priceVerdict(facts.finished, quote), quote };
    } catch (e) {
      const why = e instanceof Error ? e.message : String(e);
      this.log.warn(`no price for the finished package ${facts.finished.id}: ${why}`);
      return { facts, verdict: 'not_ready', quote: null };
    }
  }

  private async text({ facts, verdict, quote }: Judged): Promise<string | null> {
    if (verdict !== 'send' || !quote) return null;
    return (await this.texts.link(facts, quote, sampleUrl())).body;
  }
}
