import { Field, Input, t } from '@ab/web-kit';
import type { MeetingLinkFieldProps } from './MeetingLinkField.types';

export function MeetingLinkField({ value, onPatch }: MeetingLinkFieldProps) {
  return (
    <div className="sm:max-w-[460px]">
      <Field label={t.booking.meetingLink} hint={t.trialDate.meetingLinkHint}>
        {(p) => (
          <Input
            {...p}
            type="url"
            dir="ltr"
            value={value}
            onChange={(e) => onPatch({ meetingLink: e.target.value })}
          />
        )}
      </Field>
    </div>
  );
}
