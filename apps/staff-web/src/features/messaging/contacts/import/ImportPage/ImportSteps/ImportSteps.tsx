import { cn, t } from '@ab/web-kit';
import { IMPORT_STEPS } from '@/features/messaging/contacts/import/ImportPage/import-step.schemas';
import type { ImportStepsProps } from './ImportSteps.types';

export function ImportSteps({ at }: ImportStepsProps) {
  const STEP = 'flex-1 border-b-2 pb-2 text-sm';
  return (
    <ol aria-label={t.crm.contacts.web.import.stepsLabel} className="mb-5 flex gap-3">
      {IMPORT_STEPS.map((step, i) => (
        <li
          key={step}
          aria-current={i === at ? 'step' : undefined}
          className={cn(
            STEP,
            i === at ? 'border-lapis font-semibold text-ink' : 'border-rule text-ink-3',
          )}
        >
          {t.crm.contacts.web.import.steps[step]}
        </li>
      ))}
    </ol>
  );
}
