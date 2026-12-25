import { GENDERS, PROGRAMS, type Gender } from '@ab/catalog';
import { t } from '@ab/web-kit';
import type { TeacherFiltersProps } from './TeacherFilters.types';

type GenderChip = Gender | 'any';

export const GENDER_CHIPS: { value: GenderChip; label: string }[] = [
  { value: 'any', label: t.booking.genderAny },
  ...GENDERS.map((g) => ({ value: g, label: t.teachers.genderLabel[g] })),
];

export const PROGRAM_CHIPS = PROGRAMS.map((p) => ({ value: p, label: t.enums.program[p] }));

export const genderPatch = (chip: GenderChip): Parameters<TeacherFiltersProps['onChange']>[0] => ({
  genderPref: chip === 'any' ? null : chip,
  teacher: null,
});
