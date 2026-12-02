import { Button, t } from '@ab/web-kit';
import type { FooterProps } from './ReviewFooter.types';

/** Back always; save only while no clash is shown. */
export function ReviewFooter({ canSave, busy, onBack, onSave }: FooterProps) {
  return (
    <div className="flex flex-wrap justify-end gap-2.5 border-t border-rule pt-4">
      <Button type="button" variant="ghost" onClick={onBack}>
        {t.booking.back}
      </Button>
      {canSave && (
        <Button type="button" disabled={busy} onClick={onSave}>
          {busy ? t.booking.courseChange.submitting : t.booking.courseChange.submit}
        </Button>
      )}
    </div>
  );
}
