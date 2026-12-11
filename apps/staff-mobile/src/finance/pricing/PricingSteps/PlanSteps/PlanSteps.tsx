import { CUSTOM_COUNT_MAX, CUSTOM_COUNT_MIN } from '@ab/money';
import { t, FilterPills, Section } from '@ab/mobile-kit';
import { planPatch } from '@/finance/pricing/duration-pills';
import { DurationPills } from '@/finance/pricing/DurationPills';
import { Stepper } from '@/finance/pricing/Stepper';
import type { PlanStepsProps } from './PlanSteps.types';
import { PLANS } from './plan-steps.helpers';

/** The two steps that pick one package: the lesson's duration, then the package or a count. */
export function PlanSteps({ selection: s, onChange }: PlanStepsProps) {
  const p = t.pricing;
  return (
    <>
      <DurationPills
        title={p.steps.duration}
        plan={s.plan}
        value={s.duration}
        onChange={(duration) => onChange({ duration })}
      />
      <Section title={p.steps.frequency}>
        <FilterPills
          items={PLANS}
          value={s.plan}
          onChange={(plan) => onChange(planPatch(plan, s.duration))}
          accessibilityLabel={p.steps.frequency}
          role="radiogroup"
        />
        {s.plan === 'custom' ? (
          <Stepper
            label={p.customCount}
            value={s.count}
            min={CUSTOM_COUNT_MIN}
            max={CUSTOM_COUNT_MAX}
            onChange={(count) => onChange({ count })}
          />
        ) : null}
      </Section>
    </>
  );
}
