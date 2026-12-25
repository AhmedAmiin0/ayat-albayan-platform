import { genderSchema } from '@ab/catalog';
import { z } from 'zod';

export const GROUP_GENDERS = ['girls', 'boys', 'mixed'] as const;
export const groupGenderSchema = z.enum(GROUP_GENDERS);
export type GroupGender = z.infer<typeof groupGenderSchema>;

/** The children a group is for. */
export const GROUP_TAKES = z
  .record(groupGenderSchema, z.array(genderSchema).readonly())
  .readonly()
  .decode({ girls: ['female'], boys: ['male'], mixed: ['female', 'male'] });

/**
 * Why a child gets no seat, in the order the reasons are said. A full group comes last: only a
 * child who fits is sent to the waiting list.
 */
export const SEAT_REFUSALS = [
  'already_seated',
  'gender_missing',
  'group_not_mixed',
  'gender_rule',
  'age_outside',
  'join_closed',
  'teacher_not_approved',
  'student_busy',
  'group_full',
] as const;
export const seatRefusalSchema = z.enum(SEAT_REFUSALS);
export type SeatRefusal = z.infer<typeof seatRefusalSchema>;
