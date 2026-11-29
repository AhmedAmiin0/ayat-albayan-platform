import { t } from '@ab/web-kit';
import { validLength } from '@/features/teaching/schedule/edit-time/edit-time';
import { EditTimeConfirm } from '@/features/teaching/schedule/edit-time/EditTimeConfirm';
import type { EditTimeChangeProps } from './EditTimeChange.types';

/** The change to confirm, or a line saying nothing changed; nothing for an unsupported length. */
export function EditTimeChange({ lesson, form: f }: EditTimeChangeProps) {
  if (!validLength(f.value.durationMin)) return null;
  if (!f.changed) return <p className="text-xs text-ink-3">{t.lessons.timeEdit.unchanged}</p>;
  return (
    <EditTimeConfirm
      lesson={lesson}
      mode={f.mode}
      next={f.next}
      change={f.change}
      canNotify={f.canNotify}
      notify={f.notify}
      onNotify={f.setNotify}
      payoutLocked={f.lockText !== null}
    />
  );
}
