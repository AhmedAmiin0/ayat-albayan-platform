import { t } from '@ab/web-kit';
import {
  SNOOZE_PRESETS,
  snoozePresetSchema,
  type SnoozePreset,
} from '@/features/messaging/inbox/threads/crm/crm.schemas';

export const SNOOZE_OPTIONS = SNOOZE_PRESETS.map((value) => ({
  value,
  label: t.crm.inbox.screen.snooze[value],
}));

/** A preset, never a typed time; the empty choice does nothing. */
export function pickPreset(value: string, onPick: (preset: SnoozePreset) => void): void {
  const preset = snoozePresetSchema.safeParse(value);
  if (preset.success) onPick(preset.data);
}
