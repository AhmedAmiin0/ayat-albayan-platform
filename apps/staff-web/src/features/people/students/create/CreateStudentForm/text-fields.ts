import { t } from '@ab/web-kit';
import { phoneError, requiredError } from '@/features/people/students/create/create-student';
import type { TextFieldSpec, TextName } from './CreateStudentForm.types';

export const TEXT_FIELDS: Readonly<Record<TextName, TextFieldSpec>> = {
  name: { label: t.leads.studentName, check: requiredError },
  guardianName: { label: t.guardians.name, check: requiredError },
  guardianPhone: {
    label: t.guardians.phone,
    check: phoneError,
    dir: 'ltr',
    type: 'tel',
    hint: t.guardians.phoneHint,
  },
};
