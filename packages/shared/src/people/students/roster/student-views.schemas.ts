import { GENDERS, PROGRAMS, STUDENT_STATUSES } from '@ab/catalog';
import { pageOf } from '@ab/core';
import { teacherCardSchema } from '@ab/schedule';
import { z } from 'zod';
import { familyPhoneSchema } from '../../guardians';

export const studentRefSchema = z.object({
  id: z.string(),
  code: z.string().nullable(),
  name: z.string(),
  status: z.enum(STUDENT_STATUSES),
});
export type StudentRefView = z.infer<typeof studentRefSchema>;

export const studentLabelSchema = studentRefSchema.omit({ status: true });

/** One row of GET /students (v_student_list). */
export const studentListItemSchema = studentRefSchema.extend({
  program: z.enum(PROGRAMS),
  tz: z.string(),
  created_at: z.string(),
  package_remaining: z.number().nullable(),
  has_weekly: z.boolean(),
  guardian_name: z.string(),
  guardian_phone: z.string(),
  teacher_name: z.string().nullable(),
  is_test: z.boolean(),
  /** The man who teaches this girl today, only while the rule is on (R-OPEN-02). */
  man_name: z.string().nullable().optional(),
});
export type StudentListItemView = z.infer<typeof studentListItemSchema>;

/** GET /students. `girls_with_man`: null while men may teach girls, absent from an older API. */
export const studentListPageSchema = pageOf(studentListItemSchema).extend({
  girls_with_man: z.int().min(0).nullable().optional(),
});
export type StudentListPageView = z.infer<typeof studentListPageSchema>;

/** Every column of `students`: what POST and PATCH /students answer. */
export const studentRowSchema = studentRefSchema.extend({
  age: z.number().nullable(),
  brought_at: z.string().nullable(),
  brought_by: z.string().nullable(),
  code_seq: z.number(),
  contact_is_self: z.boolean(),
  created_at: z.string(),
  created_by: z.string().nullable(),
  gender: z.enum(GENDERS).nullable(),
  goal: z.string().nullable(),
  guardian_id: z.string(),
  is_test: z.boolean(),
  level: z.string().nullable(),
  meeting_link_override: z.string().nullable(),
  memorized: z.string().nullable(),
  name_normalized: z.string(),
  notes: z.string().nullable(),
  /** The pinned price version (docs/71 Part 4); null until the first package. */
  price_list_id: z.string().nullable(),
  profile_id: z.string().nullable(),
  program: z.enum(PROGRAMS),
  riwaya: z.string().nullable(),
  teacher_gender_pref: z.enum(GENDERS).nullable(),
  teacher_id: z.string().nullable(),
  tz: z.string(),
  updated_at: z.string(),
});
export type StudentRowView = z.infer<typeof studentRowSchema>;

/** GET /students/teacher-options: the active teachers, or those who may teach one student. */
export const teacherOptionSchema = teacherCardSchema.extend({
  id: z.string(),
  display_name_ar: z.string(),
  meeting_link: z.string().nullable(),
});
export type TeacherOptionView = z.infer<typeof teacherOptionSchema>;

/** GET /students/:id: the row, its family with every number, its teacher and siblings. */
export const studentProfileSchema = studentRowSchema.extend({
  guardian: z.object({
    id: z.string(),
    name: z.string(),
    phone_e164: z.string(),
    students: z.array(studentRefSchema),
    phones: z.array(familyPhoneSchema),
  }),
  teacher: teacherOptionSchema.extend({ display_name_en: z.string().nullable() }).nullable(),
  /** The override, else the teacher's fixed link (R-STU-05); null when platform_classroom. */
  meeting_link: z.string().nullable(),
  /**
   * The teacher holds lessons in our classroom (its meeting mode, else the academy default): the
   * family gets a new link per lesson. Absent from an older API, which still sent the fixed link.
   */
  platform_classroom: z.boolean().optional(),
  siblings: z.array(studentRefSchema),
});
export type StudentProfileView = z.infer<typeof studentProfileSchema>;

export const studentStatusCountsSchema = z.record(z.enum(STUDENT_STATUSES), z.number());
export type StudentStatusCountsView = z.infer<typeof studentStatusCountsSchema>;

export const mergeAnswerSchema = z.object({ merge_id: z.string() });
