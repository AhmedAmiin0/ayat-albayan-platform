import { Pressable, View } from 'react-native';
import { t, useTheme, Chevron } from '@ab/mobile-kit';
import type { DetailsStudent } from '@/calendar/details/details-text';
import { StudentName } from './StudentName';
import { line, pressedLine } from './student-line.styles';

/** The name and code; a link to the student's file when href is set. */
export function StudentLine({ student, href, go }: {
  student: DetailsStudent;
  href: string | null;
  go: (to: string) => void;
}) {
  const { color } = useTheme();
  if (!href) {
    return (
      <View style={line}>
        <StudentName student={student} />
      </View>
    );
  }
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={t.lessons.sheet.openStudent.replace('{name}', student.name)}
      onPress={() => go(href)}
      style={pressedLine}
    >
      <StudentName student={student} />
      <View style={{ flex: 1 }} />
      <Chevron to="next" color={color.ink3} size={16} />
    </Pressable>
  );
}
