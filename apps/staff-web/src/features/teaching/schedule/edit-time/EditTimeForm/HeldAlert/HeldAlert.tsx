import { Button, FormAlert, t } from '@ab/web-kit';
import { lengthText, lockedText } from '@/features/teaching/schedule/edit-time/edit-time-text';
import type { HeldAlertProps } from './HeldAlert.types';

/** The refusals that outlive an edit: a closed payout month, or a time someone else changed. */
export function HeldAlert({ lock, stale, wasLength, onRestore }: HeldAlertProps) {
  const restore = t.lessons.timeEdit.restoreLength.replace('{len}', lengthText(wasLength));
  if (lock) {
    return (
      <FormAlert>
        {lockedText(lock)}
        <span className="mt-1 block">{t.lessons.timeEdit.startOnly}</span>
        <Button type="button" variant="ghost" size="sm" className="mt-1 -ms-3" onClick={onRestore}>
          {restore}
        </Button>
      </FormAlert>
    );
  }
  return stale ? <FormAlert>{t.lessons.error.stale_time}</FormAlert> : null;
}
