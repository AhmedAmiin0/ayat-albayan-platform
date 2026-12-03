import { teacherName } from '@ab/schedule';
import { Pressable } from 'react-native';
import { pushInTab } from '@/core/nav/back-within';
import { t, locale, shape, type, useTheme, AppText, Chevron } from '@ab/mobile-kit';
import type { TeacherNameLinkProps } from './TeacherNameLink.types';

/** The teacher's name, opening her profile. */
export function TeacherNameLink({ teacher }: TeacherNameLinkProps) {
  const { color } = useTheme();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityHint={t.teachers.profile}
      onPress={() => pushInTab(`/more/teachers/${teacher.id}`)}
      style={{
        minHeight: shape.control.touch,
        flexDirection: 'row',
        alignItems: 'center',
        gap: 4,
        alignSelf: 'flex-start',
      }}
    >
      <AppText
        accessibilityRole="header"
        style={{
          fontFamily: type.ui[700],
          fontSize: type.size.base,
          lineHeight: type.lineHeight(type.size.base),
          color: color.lapis,
        }}
      >
        {teacherName(teacher, locale)}
      </AppText>
      <Chevron to="next" color={color.lapis} size={16} />
    </Pressable>
  );
}
