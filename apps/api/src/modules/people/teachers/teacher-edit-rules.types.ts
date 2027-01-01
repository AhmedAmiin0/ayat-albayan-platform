import type { Teacher } from '@ab/shared';

/** The fields of an edit that a rule asks about; one left out stays. */
export type TeacherEdit = { [K in 'phone_e164' | 'gender']?: Teacher[K] | undefined };
