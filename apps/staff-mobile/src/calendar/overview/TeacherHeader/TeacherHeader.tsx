import { View } from 'react-native';
import { t, useTheme, AppText } from '@ab/mobile-kit';
import type { TeacherHeaderProps } from './TeacherHeader.types';
import { TeacherNameLink } from './TeacherNameLink';
import { useTeacherHeader } from './use-teacher-header';

/** Time off uses neutral ink: the error colour is for errors and stopped states. */
export function TeacherHeader(props: TeacherHeaderProps) {
  const { color } = useTheme();
  const { teacher, meta, available, timeOff, noLessons, faint } = useTeacherHeader(props);
  return (
    // Sticky over the rows (SectionList): the page's own ground, so nothing shows through.
    <View style={{ gap: 2, paddingTop: 10, paddingBottom: 2, backgroundColor: color.margin }}>
      <TeacherNameLink teacher={teacher} />
      <AppText style={{ ...faint, color: color.ink2, fontVariant: ['tabular-nums'] }}>
        {meta}
      </AppText>
      {available ? <AppText style={{ ...faint, color: color.ink3 }}>{available}</AppText> : null}
      {timeOff.map((off) => (
        <AppText key={off.id} style={{ ...faint, color: color.ink2 }}>
          {off.line}
        </AppText>
      ))}
      {noLessons ? (
        <AppText style={{ ...faint, color: color.ink3 }}>{t.schedule.noLessons}</AppText>
      ) : null}
    </View>
  );
}
