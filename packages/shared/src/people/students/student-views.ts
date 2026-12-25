import type { Gender, Program, StudentStatus } from '@ab/catalog';
import type { TeacherCard } from '@ab/schedule';
import type { z } from 'zod';
import type { familyPhoneSchema } from '../guardians';
import type { studentLabelSchema } from './roster';

// Response shapes of apps/api people/students (students.mapper.ts), as the clients read them.

/** One number of a family: GET /guardians/:id `phones`, the student profile's `guardian.phones`. */
export type FamilyPhone = z.infer<typeof familyPhoneSchema>;

/** How a list or a picker names a student: never a phone, a note or a link. */
export type StudentLabel = z.infer<typeof studentLabelSchema>;

export interface StudentRef {
  id: string;
  code: string | null;
  name: string;
  status: StudentStatus;
}

/** GET /students row. */
export interface StudentListItem extends StudentRef {
  program: Program;
  tz: string;
  created_at: string;
  guardian_name: string;
  guardian_phone: string;
  teacher_name: string | null;
  /** Newest package's remaining lessons; null without a package. */
  package_remaining?: number | null;
  /** On an active weekly schedule rule. */
  has_weekly?: boolean;
  /** A test student (docs/56); absent from an older API = real. */
  is_test?: boolean;
  /** The man who teaches this girl today, only while the rule is on (R-OPEN-02). */
  man_name?: string | null;
}

/** GET /students/teacher-options: the active teachers, or those who may teach one student. */
export interface TeacherOption extends TeacherCard {
  id: string;
  display_name_ar: string;
  meeting_link: string | null;
}

/** GET /students/:id. */
export interface StudentProfile extends StudentRef {
  guardian_id: string;
  age: number | null;
  gender: Gender | null;
  program: Program;
  level: string | null;
  memorized: string | null;
  goal: string | null;
  riwaya: string | null;
  tz: string;
  teacher_id: string | null;
  meeting_link_override: string | null;
  notes: string | null;
  /** docs/30 §1; absent from an older API means the guardian's number. */
  contact_is_self?: boolean;
  /** A test student (docs/56); absent from an older API = real. */
  is_test?: boolean;
  /** The main number and a second one; absent from an older API or cache. */
  guardian: { id: string; name: string; phone_e164: string; phones?: FamilyPhone[] };
  teacher: { id: string; display_name_ar: string; meeting_link: string | null } | null;
  /** Override, else the teacher's fixed link (R-STU-05); null when platform_classroom. */
  meeting_link: string | null;
  /** The family gets a new classroom link per lesson; absent from an older API. */
  platform_classroom?: boolean;
  siblings: StudentRef[];
}

/** 409 body of POST /students (R-STU-03). */
export interface DuplicateStudentBody {
  message: 'duplicate_student';
  guardian_id: string;
  candidates: StudentRef[];
}
