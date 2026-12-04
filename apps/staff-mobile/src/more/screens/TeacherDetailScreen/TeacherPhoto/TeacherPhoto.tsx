import { teacherName } from '@ab/schedule';
import { locale, Avatar } from '@ab/mobile-kit';
import { StaffPhotoControl, teacherPhotos } from '@/account';
import { TEACHER_KEYS } from './teacher-keys';
import type { TeacherPhotoProps } from './TeacherPhoto.types';

export function TeacherPhoto({ teacher, admin }: TeacherPhotoProps) {
  const name = teacherName(teacher, locale);
  if (!admin)
    return <Avatar name={name} id={teacher.id} src={teacher.avatar_url} size="lg" decorative />;
  return (
    <StaffPhotoControl
      name={name}
      id={teacher.id}
      calls={teacherPhotos}
      photo={teacher.avatar_url ?? null}
      invalidate={TEACHER_KEYS}
    />
  );
}
