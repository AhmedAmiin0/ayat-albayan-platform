import type { PickerProps } from './Picker.types';
import { currentId, devicesOf } from './picker.helpers';

/** Device lists show only when there is more than one to choose from. */
export function Picker({ control, label }: PickerProps) {
  const devices = devicesOf(control);
  if (devices.length < 2) return null;
  return (
    <label className="grid min-w-0 flex-1 gap-1 text-xs text-ink-2">
      {label}
      <select
        value={currentId(control)}
        onChange={(e) => control.choose(e.target.value)}
        className="min-h-11 w-full rounded-md border border-rule-input bg-card px-2 text-sm text-ink"
      >
        {devices.map((d) => (
          <option key={d.deviceId} value={d.deviceId}>
            {d.label || label}
          </option>
        ))}
      </select>
    </label>
  );
}
