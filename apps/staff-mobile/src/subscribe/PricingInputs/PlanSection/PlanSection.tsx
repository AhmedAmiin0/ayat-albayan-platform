import { CUSTOM_COUNT_MAX, CUSTOM_COUNT_MIN } from '@ab/money';
import { t, FilterPills, Section } from '@ab/mobile-kit';
import { Stepper } from '@/finance';
import { PLANS } from '@/subscribe/PricingInputs/pricing-pills';
import type { PricingSectionProps } from '@/subscribe/PricingInputs/PricingInputs.types';

/** The package pills; a custom package also takes its lesson count. */
export function PlanSection({ form, onChange }: PricingSectionProps) {
  return (
    <Section title={t.subscriptions.package}>
      <FilterPills
        items={PLANS}
        value={form.plan}
        onChange={(plan) => onChange({ plan })}
        accessibilityLabel={t.subscriptions.package}
        role="radiogroup"
      />
      {form.plan === 'custom' ? (
        <Stepper
          label={t.pricing.customCount}
          value={form.count}
          min={CUSTOM_COUNT_MIN}
          max={CUSTOM_COUNT_MAX}
          onChange={(count) => onChange({ count })}
        />
      ) : null}
    </Section>
  );
}
