import { t, FilterPills, Section } from '@ab/mobile-kit';
import { Note } from '@/core/ui/feedback/Note';
import { DiscountSection } from './DiscountSection';
import { PlanSection } from './PlanSection';
import { COUNTRIES, DURATIONS } from './pricing-pills';
import type { PricingInputsProps } from './PricingInputs.types';

/** One child per package (docs/08); never computes a price. */
export function PricingInputs(props: PricingInputsProps) {
  const { form, onChange, freeDiscount = true, discountExtra } = props;
  return (
    <>
      <Section title={t.subscriptions.country}>
        <FilterPills
          items={COUNTRIES}
          value={form.country}
          onChange={(country) => onChange({ country })}
          accessibilityLabel={t.subscriptions.country}
          role="radiogroup"
        />
      </Section>
      <PlanSection form={form} onChange={onChange} />
      <Section title={t.subscriptions.duration}>
        {form.plan === 'weekly' ? (
          <Note>{t.pricing.fixedDuration}</Note>
        ) : (
          <FilterPills
            items={DURATIONS}
            value={form.duration}
            onChange={(duration) => onChange({ duration })}
            accessibilityLabel={t.subscriptions.duration}
            role="radiogroup"
          />
        )}
      </Section>
      <DiscountSection
        form={form}
        onChange={onChange}
        freeDiscount={freeDiscount}
        discountExtra={discountExtra}
      />
    </>
  );
}
