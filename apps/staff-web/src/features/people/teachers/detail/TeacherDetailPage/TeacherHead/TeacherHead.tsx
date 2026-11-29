import { teacherStatusStyle } from '@ab/money';
import { Link } from '@tanstack/react-router';
import {
  Avatar,
  Button,
  buttonVariants,
  Cartouche,
  HeadActions,
  PageHead,
  StatusChip,
  t,
  teacherLabel,
} from '@ab/web-kit';
import { StaffPhotoControl } from '@/features/people/staff-photo';
import { TeacherMeta } from '@/features/people/teachers/detail/TeacherMeta';
import type { TeacherHeadProps } from './TeacherHead.types';

/** Photo, cartouche name, status, the meta line and the admin's photo control. */
export function TeacherHead({ teacher, onEdit }: TeacherHeadProps) {
  const name = teacherLabel(teacher);
  return (
    <>
      <PageHead className="mb-3.5">
        <Avatar name={name} id={teacher.id} src={teacher.avatar_url} size="lg" decorative />
        <Cartouche>{name}</Cartouche>
        <StatusChip
          {...teacherStatusStyle[teacher.status]}
          label={t.enums.teacherStatus[teacher.status]}
        />
        <HeadActions
          primary={
            <Button variant="secondary" onClick={onEdit}>
              {t.teachers.edit}
            </Button>
          }
          more={
            <Link
              to="/admin/teachers/$teacherId/earnings"
              params={{ teacherId: teacher.id }}
              className={buttonVariants({ variant: 'secondary' })}
            >
              {t.earnings.title}
            </Link>
          }
        />
      </PageHead>
      <TeacherMeta teacher={teacher} />
      <StaffPhotoControl
        kind="teachers"
        id={teacher.id}
        name={name}
        hasPhoto={Boolean(teacher.avatar_url)}
        className="mb-4 max-w-xl"
      />
    </>
  );
}
