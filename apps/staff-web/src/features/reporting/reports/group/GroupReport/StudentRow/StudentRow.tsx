import { fillSlots } from '@ab/client-core';
import { Button, StatusChip, t } from '@ab/web-kit';
import type { StudentRowProps } from './StudentRow.types';
import { stepChip } from './student-row.helpers';

/** Every student of the lesson: the name, sent or still missing, and how many are sent. */
export function StudentRow({ steps: { steps, current, sentCount, pick } }: StudentRowProps) {
  const words = t.reports.group;
  return (
    <div role="group" aria-label={words.label} className="grid gap-2">
      <p className="text-sm font-semibold text-ink-2 tabular-nums">
        {fillSlots(words.count, { sent: sentCount, total: steps.length })}
      </p>
      <div className="flex flex-wrap gap-2">
        {steps.map((step) => (
          <Button
            key={step.id}
            type="button"
            variant="secondary"
            size="lg"
            aria-pressed={step.id === current}
            onClick={() => pick(step.id)}
            className="max-w-full aria-pressed:border-primary aria-pressed:bg-lapis-wash"
          >
            <span className="min-w-0 truncate">{step.name}</span>
            <StatusChip {...stepChip(step.sent)} size="sm" className="shrink-0" />
          </Button>
        ))}
      </div>
    </div>
  );
}
