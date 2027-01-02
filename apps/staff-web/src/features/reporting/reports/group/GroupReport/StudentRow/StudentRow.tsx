import { Button, StatusChip, t } from '@ab/web-kit';
import type { StudentRowProps } from './StudentRow.types';
import { stepChip } from './student-row.helpers';

/** Every student of the lesson: the name, sent or still missing, and how many are sent. */
export function StudentRow({ steps: { steps, current, pick }, count }: StudentRowProps) {
  return (
    <div role="group" aria-label={t.reports.group.label} className="grid grid-cols-1 gap-2">
      <p className="text-sm font-semibold text-ink-2 tabular-nums">{count}</p>
      <div className="flex flex-wrap gap-2">
        {steps.map((step) => (
          <Button
            key={step.id}
            type="button"
            variant="secondary"
            size="lg"
            aria-pressed={step.id === current?.id}
            onClick={() => pick(step.id)}
            className="h-auto min-h-12 max-w-full py-2 aria-pressed:border-primary aria-pressed:bg-lapis-wash"
          >
            <span className="min-w-0 text-start whitespace-normal wrap-anywhere">{step.name}</span>
            <StatusChip {...stepChip(step.state)} size="sm" className="shrink-0" />
          </Button>
        ))}
      </div>
    </div>
  );
}
