import type { SalesStudentDetails } from '@ab/shared';
import type { SalesStudentView } from './SalesStudentScreen.types';
import { formatPhone } from '@ab/core';
import { t, ltr } from '@ab/mobile-kit';
import { fill } from '@/sales/sales/lib/sales-text';

/** Under the name: the code · the guardian's phone; then the program · the teacher. */
function headLines(student: SalesStudentDetails['student']) {
  const { code, guardian_phone: phone, program, teacher_name: teacher } = student;
  return {
    subtitle: [code, ...(phone ? [formatPhone(phone)] : [])].map(ltr).join(' · '),
    about: [
      t.enums.program[program],
      ...(teacher ? [fill(t.sales.student.teacher, { name: teacher })] : []),
    ],
  };
}

/** Any student reads as hers (docs/16 row 36); `mine` absent in an old cache means hers. */
export function viewOf(data: SalesStudentDetails, renewsAny: boolean): SalesStudentView {
  const mine = data.mine !== false;
  // Money and the course's teacher / times: her student (`mine` follows the
  // ownership rule), ANY with sales.renew_any, as the API's own check.
  const acts = mine || renewsAny;
  const { about, subtitle } = headLines(data.student);
  return { data, mine, acts, phone: data.student.guardian_phone, about, subtitle };
}
