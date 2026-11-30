import type { ReactNode } from 'react';
import { StatusChip, t } from '@ab/web-kit';
import type { QuoteResponse } from '@/features/finance/pricing/api';
import { durationLabel, packageCopy, sessionsOf } from '@/features/finance/pricing/format';
import { FxNote } from './FxNote';
import { QuotePrice } from './QuotePrice';
import { Money } from '@/features/finance/pricing/Money';
import { OfferActions } from '@/features/finance/pricing/OfferActions';

function Row({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex items-baseline justify-between gap-3 border-b border-rule py-2 last:border-b-0">
      <dt className="text-ink-2">{label}</dt>
      <dd className="font-semibold text-ink">{children}</dd>
    </div>
  );
}

export interface QuoteResultProps {
  quote: QuoteResponse;
  /** The quote belongs to the previous choice: the offer buttons are disabled. */
  stale: boolean;
}

/** One quote from GET /pricing/quote (docs/08 §3): nothing here is computed on the client. */
export function QuoteResult({ quote: q, stale }: QuoteResultProps) {
  const copy = packageCopy(q.package);
  return (
    <div className="grid content-start gap-4">
      <div className="grid gap-1">
        <div className="flex flex-wrap items-center gap-2">
          <h3 className="text-lg font-semibold text-ink">{copy.name}</h3>
          {q.popular && <StatusChip tone="neutral" size="sm" label={t.pricing.popularBadge} />}
          {q.featured && <StatusChip tone="neutral" size="sm" label={t.pricing.bulkBadge} />}
        </div>
        <p className="text-sm text-ink-2">{copy.tagline}</p>
        <p className="text-sm text-ink-2">
          {sessionsOf(q)} · {durationLabel(q.duration)} {t.pricing.perCircle}
        </p>
      </div>
      <QuotePrice quote={q} />
      <dl className="text-sm">
        <Row label={t.pricing.perCircleLabel}>
          <Money amount={q.perLesson} currency={q.currency} />
        </Row>
        <Row label={t.pricing.total}>
          <Money amount={q.total} currency={q.currency} />
        </Row>
        {q.discount > 0 && (
          <Row label={t.pricing.afterDiscount}>
            <Money amount={q.afterDiscount} currency={q.currency} />
          </Row>
        )}
      </dl>
      {q.fx && <FxNote fx={q.fx} />}
      <OfferActions quote={q} stale={stale} />
      <p className="text-xs text-ink-3 text-pretty">{t.pricing.trialNote}</p>
    </div>
  );
}
