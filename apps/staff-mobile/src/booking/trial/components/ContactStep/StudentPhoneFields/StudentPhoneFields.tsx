import { t, Field, ErrorLine } from '@ab/mobile-kit';
import { Note } from '@/core/ui/feedback/Note';
import { isMissing, shownPhoneProblem } from '@/booking/trial/components/ContactStep/contact-errors';
import type { ContactPartProps } from '@/booking/trial/components/ContactStep/ContactStep.types';

/** R-LEAD-06: the phone is checked by normalizePhone (rule 7). */
export function StudentPhoneFields({ value, onChange, tried }: ContactPartProps) {
  const phone = shownPhoneProblem(value.phone, tried);
  return (
    <>
      <Field
        label={t.leads.studentName}
        required
        value={value.studentName}
        onChangeText={(studentName) => onChange({ studentName })}
      />
      {isMissing(value.studentName, tried) ? <ErrorLine message={t.common.required} /> : null}
      <Field
        label={t.guardians.phone}
        required
        accessibilityHint={t.guardians.phoneHint}
        ltr
        keyboardType="phone-pad"
        value={value.phone}
        onChangeText={(text) => onChange({ phone: text })}
      />
      <Note>{t.guardians.phoneHint}</Note>
      {phone ? <ErrorLine message={t.common.phoneErrors[phone]} /> : null}
    </>
  );
}
