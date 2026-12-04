import { type, useTheme, AppText, Ltr } from '@ab/mobile-kit';
import type { DetailsStudent } from '@/calendar/details/details-text';

export function StudentName({ student }: { student: DetailsStudent }) {
  const { color } = useTheme();
  return (
    <>
      <AppText
        style={{
          flexShrink: 1,
          fontFamily: type.ui[600],
          fontSize: type.size.body,
          lineHeight: type.lineHeight(type.size.body),
          color: color.ink,
        }}
      >
        {student.name}
      </AppText>
      <Ltr style={{ fontFamily: type.ui[500], fontSize: type.size['2xs'], color: color.ink3 }}>
        {student.code}
      </Ltr>
    </>
  );
}
