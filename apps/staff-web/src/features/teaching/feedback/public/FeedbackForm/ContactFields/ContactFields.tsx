import { Field, Input, controlClass, t, cn } from '@ab/web-kit';
import type { ContactFieldsProps } from './ContactFields.types';

/** The optional note and contact phone. */
export function ContactFields({ note, onNote, phone, onPhone, badPhone }: ContactFieldsProps) {
  return (
    <>
      <Field label={t.feedback.note}>
        {(p) => (
          <textarea
            {...p}
            rows={3}
            maxLength={2000}
            value={note}
            onChange={(e) => onNote(e.target.value)}
            className={cn(
              controlClass,
              'field-sizing-content min-h-24 py-2 leading-relaxed sm:min-h-24',
            )}
          />
        )}
      </Field>
      <Field label={t.feedback.contact} error={badPhone ? t.feedback.phoneInvalid : undefined}>
        {(p) => (
          <Input
            {...p}
            dir="ltr"
            type="tel"
            inputMode="tel"
            value={phone}
            onChange={(e) => onPhone(e.target.value)}
          />
        )}
      </Field>
    </>
  );
}
