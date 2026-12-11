import { CUSTOM_COUNT_MAX, CUSTOM_COUNT_MIN, durationFromText } from '@ab/money';
import { t } from '@ab/web-kit';
import { SegmentStep } from '@/features/finance/pricing/calculator/SegmentStep';
import { Stepper } from '@/features/finance/pricing/calculator/Stepper';
import type { PackageStepsProps } from './PackageSteps.types';
import { durationOptions, packagePatch, PACKAGE_OPTIONS } from './package-steps.helpers';

/** The duration and package steps (docs/08 §3): what one quote asks and a price list does not. */
export function PackageSteps({ sel, onChange }: PackageStepsProps) {
  return (
    <>
      <SegmentStep
        label={t.pricing.steps.duration}
        options={durationOptions(sel.pkg)}
        value={String(sel.duration)}
        onChange={(v) => onChange({ duration: durationFromText(sel.pkg, v) })}
      />
      <SegmentStep
        label={t.pricing.steps.frequency}
        options={PACKAGE_OPTIONS}
        value={sel.pkg}
        onChange={(pkg) => onChange(packagePatch(pkg, sel.duration))}
      >
        {sel.pkg === 'custom' && (
          <div className="mt-2">
            <Stepper
              label={t.pricing.customCount}
              value={sel.count}
              min={CUSTOM_COUNT_MIN}
              max={CUSTOM_COUNT_MAX}
              onChange={(count) => onChange({ count })}
            />
          </div>
        )}
      </SegmentStep>
    </>
  );
}
