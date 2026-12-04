import { teacherName } from '@ab/schedule';
import { pathKey, locale, Avatar } from '@ab/mobile-kit';
import { StaffPhotoControl, teacherPhotos } from '@/account';
import type { TeacherPhotoProps } from './TeacherPhoto.types';

/** Every query where a new teacher photo must show. */
const TEACHER_KEYS = [pathKey('/teachers'), pathKey('/sales/teachers')];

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
