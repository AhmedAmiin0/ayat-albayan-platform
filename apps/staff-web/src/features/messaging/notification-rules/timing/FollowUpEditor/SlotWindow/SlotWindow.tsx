import { t } from '@ab/web-kit';
import { CountInput } from '@/features/messaging/notification-rules/timing/CountInput';
import type { SlotWindowProps } from './SlotWindow.types';

/** How far ahead the offered slots start and how many days they span. */
export function SlotWindow({ draft, onChange, disabled, describedBy, invalid }: SlotWindowProps) {
  const field = { disabled, describedBy, invalid };
  return (
    <span className="flex flex-wrap items-center gap-x-3 gap-y-1.5">
      <CountInput
        {...field}
        label={t.notificationRules.timing.slotsFromLabel}
        unit={t.notificationRules.timing.slotsFromUnit}
        value={draft.from}
        onChange={(from) => onChange({ ...draft, from })}
        bounds={{ min: 1, max: 168 }}
      />
      <CountInput
        {...field}
        label={t.notificationRules.timing.slotsToLabel}
        unit={t.notificationRules.timing.slotsToUnit}
        value={draft.to}
        onChange={(to) => onChange({ ...draft, to })}
        bounds={{ min: 1, max: 30 }}
      />
    </span>
  );
}
