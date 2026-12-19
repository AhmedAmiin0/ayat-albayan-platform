import { Select, t } from '@ab/web-kit';
import type { SnoozePickerProps } from './SnoozePicker.types';
import { pickPreset, SNOOZE_OPTIONS } from './snooze-picker.helpers';

/** Snooze: hides the chat until the picked length has passed, by the server's clock. */
export function SnoozePicker(props: SnoozePickerProps) {
  return (
    <Select
      aria-label={t.crm.inbox.actions.snooze}
      value=""
      disabled={props.disabled}
      onChange={(e) => pickPreset(e.target.value, props.onPick)}
      className="w-auto"
    >
      <option value="">{t.crm.inbox.actions.snooze}</option>
      {SNOOZE_OPTIONS.map((o) => (
        <option key={o.value} value={o.value}>
          {o.label}
        </option>
      ))}
    </Select>
  );
}
