import { Button, t } from '@ab/web-kit';
import { fillText } from '@/features/messaging/notification-rules/rule-text';
import { CountInput } from '@/features/messaging/notification-rules/timing/CountInput';
import { canAdd, removable, withHour, withNextHour, withoutHour } from './follow-up';
import type { FollowUpEditorProps } from './FollowUpEditor.types';
import { SlotWindow } from './SlotWindow';

/** Up to five ascending follow-ups in hours (docs/26b §6a 1.15, 1.17-1.18). */
export function FollowUpEditor(props: FollowUpEditorProps) {
  const { draft, onChange, disabled, describedBy, invalid } = props;
  const field = { disabled, describedBy, invalid };
  return (
    <span className="grid gap-1.5">
      <span className="flex flex-wrap items-center gap-x-3 gap-y-1.5">
        {draft.hours.map((h, i) => (
          // The list only grows or shrinks at its end, so the index is a stable key.
          <span key={i} className="inline-flex items-center gap-1">
            <CountInput
              {...field}
              label={fillText(t.notificationRules.timing.followUpLabel, { n: i + 1 })}
              unit={t.notificationRules.timing.followUpUnit}
              value={h}
              onChange={(value) => onChange(withHour(draft, i, value))}
              bounds={{ min: 1, max: 720 }}
            />
            {removable(draft.hours, i) && (
              <Button
                size="sm"
                variant="ghost"
                disabled={disabled}
                onClick={() => onChange(withoutHour(draft, i))}
              >
                {fillText(t.notificationRules.timing.followUpRemove, { n: i + 1 })}
              </Button>
            )}
          </span>
        ))}
        {canAdd(draft.hours) && (
          <Button
            size="sm"
            variant="ghost"
            disabled={disabled}
            onClick={() => onChange(withNextHour(draft))}
          >
            {t.notificationRules.timing.followUpAdd}
          </Button>
        )}
      </span>
      <SlotWindow {...props} />
    </span>
  );
}
