import { Checkbox, NuqtaGlyph, t } from '@ab/web-kit';
import type { RenewalOldReminderProps } from './RenewalOldReminder.types';

/** The message sent today leaves no trace here, so only the admin can say that it stopped. */
export function RenewalOldReminder({ id, isStopped, onStopped }: RenewalOldReminderProps) {
  return (
    <div className="grid gap-1 rounded-md border border-act/25 bg-act-soft px-3 pt-3 pb-1 text-sm text-ink">
      <p id={id} role="note" className="flex items-start gap-2">
        <NuqtaGlyph shape="hollow" className="mt-1 text-act" />
        <span>{t.paymentLinks.auto.preview.oldReminder}</span>
      </p>
      <Checkbox
        label={t.paymentLinks.auto.preview.oldReminderStopped}
        checked={isStopped}
        onCheckedChange={onStopped}
      />
    </div>
  );
}
