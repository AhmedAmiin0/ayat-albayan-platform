import { Cartouche, PageHead, TabPanel, Tabs, t } from '@ab/web-kit';
import { CalcSteps } from '@/features/finance/pricing/calculator/CalcSteps';
import { CatalogSection } from './CatalogSection';
import type { PricingPageProps } from './PricingPage.types';
import { PRICING_TABS_ID, pricingTabs } from './pricing-tabs';
import { QuoteSection } from './QuoteSection';
import { usePricingPage } from './use-pricing-page';

const calcGrid = 'grid gap-x-10 gap-y-8 @min-[880px]:grid-cols-[minmax(0,1fr)_minmax(320px,400px)]';

/** Every price comes from the API (docs/08); the steps only choose what to ask for. */
export function PricingPage({ tab, onTab }: PricingPageProps) {
  const v = usePricingPage();
  return (
    <>
      <PageHead className="mb-2">
        <Cartouche>{t.pricing.title}</Cartouche>
        <span className="text-xs text-ink-3">{t.pricing.kicker}</span>
      </PageHead>
      <p className="mb-4 max-w-[70ch] text-body text-pretty text-ink-2">{t.pricing.subtitle}</p>
      <Tabs
        label={t.pricing.tabs.label}
        tabs={pricingTabs()}
        value={tab}
        onChange={onTab}
        idPrefix={PRICING_TABS_ID}
      />
      <TabPanel idPrefix={PRICING_TABS_ID} value={tab}>
        {tab === 'calculator' && (
          <div className={calcGrid}>
            <CalcSteps sel={v.sel} onChange={v.onChange} />
            <QuoteSection quote={v.quote} stale={v.stale} />
          </div>
        )}
        {tab === 'prices' && <CatalogSection asked={v.asked} />}
      </TabPanel>
    </>
  );
}
