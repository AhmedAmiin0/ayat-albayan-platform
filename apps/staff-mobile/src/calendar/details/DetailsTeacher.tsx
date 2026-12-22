import { View } from 'react-native';
import { Avatar } from '@ab/mobile-kit';
import { DetailsLine } from './DetailsGroup';
import { teacherLabel, type DetailsLesson } from './details-text';

interface DetailsTeacherProps {
  teacher: DetailsLesson['teacher'];
  /** The admin's sheet: the teacher's photo (or initials) at 28pt beside the name. */
  photo: boolean;
}

/** Read once; the avatar beside it is decorative. */
export function DetailsTeacher({ teacher, photo }: DetailsTeacherProps) {
  const name = teacherLabel(teacher);
  if (!photo) return <DetailsLine tone="ink">{name}</DetailsLine>;
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
      <Avatar name={name} id={teacher.id} src={teacher.avatar_url} size="sm" decorative />
      <DetailsLine tone="ink">{name}</DetailsLine>
    </View>
  );
}
