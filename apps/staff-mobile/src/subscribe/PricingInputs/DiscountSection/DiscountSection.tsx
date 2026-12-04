import { t, FilterPills, Section } from '@ab/mobile-kit';
import { DiscountField } from '@/finance';
import { DISCOUNT_PILLS } from '@/subscribe/PricingInputs/pricing-pills';
import type { DiscountSectionProps } from '@/subscribe/PricingInputs/PricingInputs.types';

/** The site's discount pills, the free number when allowed, and the caller's extra row. */
export function DiscountSection(props: DiscountSectionProps) {
  const { form, onChange, freeDiscount, discountExtra } = props;
  return (
    <Section title={t.subscriptions.discount}>
      <FilterPills
        items={DISCOUNT_PILLS}
        value={form.discount}
        onChange={(discount) => onChange({ discount })}
        accessibilityLabel={t.subscriptions.discount}
        role="radiogroup"
      />
      {freeDiscount ? (
        <DiscountField value={form.discount} onChange={(discount) => onChange({ discount })} />
      ) : null}
      {discountExtra}
    </Section>
  );
}
