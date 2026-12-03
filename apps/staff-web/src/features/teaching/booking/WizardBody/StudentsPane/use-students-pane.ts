import { guardianCountry } from '@/features/teaching/booking/steps/package/price';
import { useBookingMode } from '@/features/teaching/booking/mode';
import { isNewStudent } from '@/features/teaching/booking/steps/who/new-student';
import type { WizardBodyProps } from '@/features/teaching/booking/WizardBody/WizardBody.types';
import type { StudentsPaneState } from './StudentsPane.types';

const EMPTY_LEAD = { name: '', guardianName: '', guardianPhone: '' };

export function useStudentsPane({ draft, primary, patch }: WizardBodyProps): StudentsPaneState {
  return {
    mode: useBookingMode(),
    leadPath: isNewStudent(draft) && !primary,
    lead: draft.newStudent ?? EMPTY_LEAD,
    onLead: ({ newStudent, ...rest }) =>
      patch({
        ...rest,
        ...(newStudent
          ? { newStudent, country: guardianCountry({ phone_e164: newStudent.guardianPhone }) }
          : {}),
      }),
  };
}
