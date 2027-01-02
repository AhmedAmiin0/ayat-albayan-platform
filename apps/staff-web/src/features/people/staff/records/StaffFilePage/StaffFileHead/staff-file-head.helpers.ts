import type { StaffFile } from '@ab/shared';
import { t } from '@ab/web-kit';
import { jobText } from '@/features/people/staff/api';

/** What somebody does, where, and under whom; what is not said is left out of the line. */
export const metaText = (person: StaffFile): string =>
  [
    jobText(person),
    person.department?.name,
    person.manager && t.hr.file.under.replace('{name}', person.manager.name),
  ]
    .filter(Boolean)
    .join(' · ');
