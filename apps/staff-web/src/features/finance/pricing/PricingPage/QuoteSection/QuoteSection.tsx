import { FormAlert, t, cn } from '@ab/web-kit';
import { quoteSummary } from '@/features/finance/pricing/format';
import { QuoteResult } from '@/features/finance/pricing/calculator/QuoteResult';
import type { QuoteSectionProps } from './QuoteSection.types';

export function QuoteSection({ quote, stale }: QuoteSectionProps) {
  return (
    <section
      aria-labelledby="pricing-result"
      aria-busy={quote.isFetching}
      className={cn(
        'grid content-start gap-3 border-t border-rule pt-6',
        '@min-[880px]:border-t-0 @min-[880px]:border-s @min-[880px]:ps-10 @min-[880px]:pt-0',
      )}
    >
      <h2 id="pricing-result" className="font-display text-h4 font-bold text-ink">
        {t.pricing.resultTitle}
      </h2>
      {/* Screen readers hear the new price once it is in (not the whole card). */}
      <p className="sr-only" aria-live="polite">
        {quote.data && !stale ? quoteSummary(quote.data) : ''}
      </p>
      {quote.isError && <FormAlert>{t.common.error}</FormAlert>}
      {quote.isPending && <p className="py-6 text-ink-3">{t.common.loading}</p>}
      {quote.data && (
        <div
          className={cn(
            'transition-opacity duration-press',
            quote.isPlaceholderData && 'opacity-60',
          )}
        >
          <QuoteResult quote={quote.data} stale={stale} />
        </div>
      )}
    </section>
  );
}
