import { Toast, t } from '@ab/web-kit';
import { UndoToast } from '@/features/platform/settings/values/sheet/UndoToast';
import type { ValuesToastsProps } from './ValuesToasts.types';

/** The undo toast of the last save wins over a custom-value note. */
export function ValuesToasts({
  note,
  onDismiss,
  onUndo,
  customNote,
  onDismissCustom,
}: ValuesToastsProps) {
  if (note) {
    return (
      <UndoToast
        key={note.id}
        message={t.settingsValues.saved}
        onDismiss={onDismiss}
        onUndo={() => onUndo(note)}
      />
    );
  }
  if (!customNote) return null;
  return <Toast message={customNote} onDismiss={onDismissCustom} />;
}
