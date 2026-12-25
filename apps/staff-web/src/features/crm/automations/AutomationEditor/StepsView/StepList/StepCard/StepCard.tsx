import { Button, FormAlert, t } from '@ab/web-kit';
import { problemText } from '@/features/crm/automations/api';
import type { StepCardProps } from './StepCard.types';
import { stepSummary } from './step-summary';

/** One step: its kind and a one-line summary; a problem stands on the card itself. */
export function StepCard({ step, picked, problem, onPick }: StepCardProps) {
  return (
    <div className="grid gap-1">
      <Button
        variant="secondary"
        aria-pressed={picked}
        onClick={() => onPick(step.key)}
        className="h-auto min-h-11 w-full justify-start gap-3 whitespace-normal py-2 text-start aria-pressed:border-lapis aria-pressed:font-semibold"
      >
        <span className="font-semibold">{t.crm.automations.steps[step.kind]}</span>
        <span className="line-clamp-2 text-xs text-ink-2">{stepSummary(step)}</span>
      </Button>
      {problem && <FormAlert>{problemText(problem)}</FormAlert>}
    </div>
  );
}
