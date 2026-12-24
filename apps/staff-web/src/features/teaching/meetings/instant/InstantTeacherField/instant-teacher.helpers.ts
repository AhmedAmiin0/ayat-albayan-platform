import type { BookingTeacherOption } from '@ab/schedule';
import { teacherLabel } from '@ab/web-kit';
import type { TeacherChoiceCard } from '@/components/TeacherSelect';

export const asChoice = (option: BookingTeacherOption): TeacherChoiceCard => ({
  ...option,
  name: teacherLabel(option),
});
