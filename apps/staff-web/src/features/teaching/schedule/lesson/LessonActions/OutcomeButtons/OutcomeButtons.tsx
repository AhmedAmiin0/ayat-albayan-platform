import { Button, ButtonRow, t } from '@ab/web-kit';
import type { OutcomeButtonsProps } from './OutcomeButtons.types';

export function OutcomeButtons({ outcomes, size, busy, onOutcome }: OutcomeButtonsProps) {
  if (outcomes.length === 0) return null;
  return (
    <div role="group" aria-label={t.teacherDash.markAttendance} className="grid gap-1.5">
      <p className="text-xs font-semibold text-ink-3">{t.teacherDash.markAttendance}</p>
      <ButtonRow>
        {outcomes.map((event) => (
          <Button
            key={event}
            type="button"
            variant="secondary"
            size={size}
            disabled={busy}
            onClick={() => onOutcome(event)}
          >
            {t.lessons.event[event]}
          </Button>
        ))}
      </ButtonRow>
    </div>
  );
}
