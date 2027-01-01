import { FilterPills, Section, t } from '@ab/mobile-kit';
import { Note } from '@/core/ui/feedback/Note';
import { durationPills } from '@/finance/pricing/duration-pills';
import type { DurationPillsProps } from './DurationPills.types';

/** The lesson lengths the chosen plan is sold at. */
export function DurationPills({ title, plan, value, onChange }: DurationPillsProps) {
  return (
    <Section title={title}>
      <FilterPills
        items={durationPills(plan)}
        value={value}
        onChange={onChange}
        accessibilityLabel={title}
        role="radiogroup"
      />
      {value === null ? <Note>{t.pricing.durationOpen}</Note> : null}
    </Section>
  );
}
