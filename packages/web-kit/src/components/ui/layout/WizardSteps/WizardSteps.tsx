import { cn } from '@ab/web-kit/lib/utils';
import { NuqtaGlyph } from '@ab/web-kit/components/ui/display/nuqta-glyph';
import type { WizardStepsProps } from './WizardSteps.types';
import { shapeOf, stepOfText } from './wizard-steps.helpers';

/** On a phone only the current step keeps its name on screen; a screen reader hears all. */
export function WizardSteps({ labels, current, stepOf }: WizardStepsProps) {
  return (
    <div className="mb-5 grid gap-2">
      <p className="text-xs text-ink-3 tabular-nums">
        {stepOfText({ stepOf, current, total: labels.length })}
      </p>
      <ol className="flex flex-wrap gap-x-5 gap-y-1.5 border-b border-rule pb-2.5 text-sm">
        {labels.map((label, i) => (
          <li
            key={label}
            aria-current={i === current ? 'step' : undefined}
            className={cn(
              'flex min-h-11 items-center gap-1.5',
              i === current ? 'font-semibold text-ink' : 'text-ink-3',
            )}
          >
            <NuqtaGlyph shape={shapeOf(i, current)} />
            <span className={cn(i !== current && 'max-sm:sr-only')}>{label}</span>
          </li>
        ))}
      </ol>
    </div>
  );
}
