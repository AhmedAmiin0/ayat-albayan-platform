import { t, Field, ErrorLine } from '@ab/mobile-kit';
import { Note } from '@/core/ui/feedback/Note';
import { ageValid } from '@/booking/trial/lib/draft';
import { ContactIsSelfPills } from '@/student-file';
import { isMissing } from '@/booking/trial/components/ContactStep/contact-errors';
import type { ContactPartProps } from '@/booking/trial/components/ContactStep/ContactStep.types';
import { PillGroup } from '@/booking/trial/components/ContactStep/PillGroup';

export function GuardianFields({ value, onChange, tried }: ContactPartProps) {
  return (
    <>
      <PillGroup label={t.familyAuth.contactIsSelf.label}>
        <ContactIsSelfPills
          value={value.contactIsSelf === true}
          onChange={(contactIsSelf) => onChange({ contactIsSelf })}
        />
      </PillGroup>
      <Note>{t.familyAuth.contactIsSelf.hint}</Note>
      <Field
        label={t.guardians.name}
        required
        value={value.guardianName}
        onChangeText={(guardianName) => onChange({ guardianName })}
      />
      {isMissing(value.guardianName, tried) ? <ErrorLine message={t.common.required} /> : null}
      <Field
        label={t.leads.studentAge}
        ltr
        keyboardType="number-pad"
        maxLength={2}
        value={value.age}
        onChangeText={(age) => onChange({ age })}
      />
      {ageValid(value.age) ? null : <ErrorLine message={t.students.ageInvalid} />}
    </>
  );
}
