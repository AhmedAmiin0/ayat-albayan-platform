import type { Gender } from '@ab/catalog';
import type { TeacherCard } from '@ab/schedule';

export interface TeacherChoiceCard extends TeacherCard {
  id: string;
  /** As the page writes it, a maximum or a city included. */
  name: string;
  /** Shown but not to be picked: no weekly availability. */
  isOff?: boolean | undefined;
}

export interface TeacherSelectProps {
  label: string;
  hint?: string | undefined;
  error?: string | undefined;
  required?: boolean | undefined;
  /** The API's list for the student; absent while it loads. */
  teachers: readonly TeacherChoiceCard[] | undefined;
  /** Known gender: an empty list for a girl then says that no woman is free. */
  studentGender?: Gender | '' | null | undefined;
  /** The first, empty choice; left out = there is always a teacher. */
  none?: string | undefined;
  disabled?: boolean | undefined;
  value: string;
  onChange: (teacherId: string) => void;
}
