import { FilterPills, Section, t } from '@ab/mobile-kit';
import type { LinkTargetPillsProps } from './LinkTargetPills.types';
import { targetItems } from './target-items';

/** Offered only while the student has an open unpaid package. */
export function LinkTargetPills({ open, value, onChange }: LinkTargetPillsProps) {
  const label = t.paymentLinks.target.label;
  const items = targetItems(open);
  if (open.length === 0) return null;
  return (
    <Section title={label}>
      <FilterPills
        wrap
        role="radiogroup"
        accessibilityLabel={label}
        items={items}
        value={value}
        onChange={onChange}
      />
    </Section>
  );
}
