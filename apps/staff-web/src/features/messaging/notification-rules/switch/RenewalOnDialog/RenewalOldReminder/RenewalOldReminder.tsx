import { Checkbox, NuqtaGlyph, t } from '@ab/web-kit';
import type { RenewalOldReminderProps } from './RenewalOldReminder.types';

const P = t.paymentLinks.auto.preview;

/** The message sent today leaves no trace here, so only the admin can say that it stopped. */
export function RenewalOldReminder({ id, isStopped, onStopped }: RenewalOldReminderProps) {
  return (
    <div className="grid gap-1 rounded-md border border-act/25 bg-act-soft px-3 pt-3 pb-1 text-sm text-ink">
      <p id={id} role="note" className="flex items-start gap-2">
        <NuqtaGlyph shape="hollow" className="mt-1 text-act" />
        <span>{P.oldReminder}</span>
      </p>
      <Checkbox label={P.oldReminderStopped} checked={isStopped} onCheckedChange={onStopped} />
    </div>
  );
}
