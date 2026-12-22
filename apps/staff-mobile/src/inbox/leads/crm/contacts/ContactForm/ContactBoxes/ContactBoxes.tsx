import { Field, t } from '@ab/mobile-kit';
import type { ContactBoxesProps } from './ContactBoxes.types';

/** The name, the WhatsApp number and the two handles (LTR islands, no capitals). */
export function ContactBoxes({ form, onChange, nameShown, phoneShown }: ContactBoxesProps) {
  return (
    <>
      {nameShown ? (
        <Field
          label={t.crm.contacts.phone.form.name}
          value={form.name}
          onChangeText={(name) => onChange({ name })}
          testID="contact-name"
        />
      ) : null}
      {phoneShown ? (
        <Field
          label={t.crm.contacts.phone.form.phone}
          value={form.phone}
          onChangeText={(phone) => onChange({ phone })}
          keyboardType="phone-pad"
          ltr
          testID="contact-phone"
        />
      ) : null}
      <Field
        label={t.crm.contacts.phone.form.instagram}
        value={form.instagram}
        onChangeText={(instagram) => onChange({ instagram })}
        autoCapitalize="none"
        ltr
        testID="contact-instagram"
      />
      <Field
        label={t.crm.contacts.phone.form.messenger}
        value={form.messenger}
        onChangeText={(messenger) => onChange({ messenger })}
        autoCapitalize="none"
        ltr
        testID="contact-messenger"
      />
    </>
  );
}
