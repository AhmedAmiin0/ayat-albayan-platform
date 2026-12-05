import { FormAlert, ListSkeleton, t } from '@ab/web-kit';
import { FxNote } from '@/features/finance/pricing/calculator/FxNote';
import { PdfDownload } from '@/features/finance/pricing/PdfDownload';
import { PlansTable } from '@/features/finance/pricing/PlansTable';
import type { CatalogSectionProps } from './CatalogSection.types';
import { useCatalogSection } from './use-catalog-section';

/** Shows the rate's source when prices are converted. */
export function CatalogSection({ asked }: CatalogSectionProps) {
  const catalog = useCatalogSection({ asked });
  return (
    <section aria-labelledby="pricing-table" className="grid gap-3">
      <div>
        <h2 id="pricing-table" className="font-display text-h4 font-bold text-ink">
          {t.pricing.tableTitle}
        </h2>
        <p className="text-xs text-ink-3">{t.pricing.tableSubtitle}</p>
      </div>
      <PdfDownload sel={asked} />
      {catalog.isError && <FormAlert>{t.common.error}</FormAlert>}
      {catalog.isPending && <ListSkeleton />}
      {catalog.data && <PlansTable packages={catalog.data.packages} />}
      {catalog.data?.fx && <FxNote fx={catalog.data.fx} />}
    </section>
  );
}
