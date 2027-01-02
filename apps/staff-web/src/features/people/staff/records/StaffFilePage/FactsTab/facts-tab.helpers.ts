import type { StaffFile } from '@ab/shared';
import { t } from '@ab/web-kit';
import { jobText } from '@/features/people/staff/api';
import { dayText } from '@/features/people/staff/records/day-text';
import type { Fact } from '@/features/people/staff/records/FactList';
import { residenceOf } from '@/features/people/staff/records/person-fields';

const N = t.hr.newPerson;
const L = t.hr.list;
const UNSET = t.common.unset;

const workText = ({ work_kind }: StaffFile): string =>
  work_kind === null ? UNSET : t.hr.staff.workKinds[work_kind];
const startText = ({ started_on }: StaffFile): string =>
  started_on === null ? UNSET : dayText(started_on);

const placeOf = ({ department, manager }: StaffFile) => [
  { label: N.department, value: department?.name ?? L.noDepartment },
  { label: L.columns.manager, value: manager?.name ?? L.noManager },
];

/** Everything a file says of its person, in words; what nobody said yet is written so. */
export const factsOf = (person: StaffFile): Fact[] => [
  { label: N.jobTitle, value: jobText(person) || UNSET },
  ...placeOf(person),
  { label: N.workKind, value: workText(person) },
  { label: t.hr.file.residence, value: t.hr.file.residences[residenceOf(person.lives_abroad)] },
  { label: N.startedOn, value: startText(person) },
  { label: N.phone, value: person.phone_e164 ?? UNSET, ltr: person.phone_e164 !== null },
];
