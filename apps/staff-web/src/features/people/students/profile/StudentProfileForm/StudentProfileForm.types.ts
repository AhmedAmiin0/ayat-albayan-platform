import type { StudentProfile } from '@ab/shared';
import type { teacherLabel } from '@ab/web-kit';
import type { ProfileValues } from '@/features/people/students/profile/profile-form';

export interface StudentProfileFormProps {
  student: StudentProfile;
  /** The guardian's phone: the stop's done block opens the chat. */
  chatPhone?: string | undefined;
}

export type SelectName = 'gender' | 'program' | 'status' | 'teacher_id';
export type FieldName = Exclude<keyof ProfileValues, 'contact_is_self'>;

export interface SelectOption {
  value: string;
  label: string;
}

export interface ProfileMessage {
  ok: boolean;
  text: string;
}

export type TeacherChoice = Parameters<typeof teacherLabel>[0] & { id: string };
