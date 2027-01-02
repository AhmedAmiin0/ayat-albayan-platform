import { View } from 'react-native';
import { t, type, useTheme, AppText, InsetGroup } from '@ab/mobile-kit';
import type { AgendaDay } from './agenda';
import { DayLesson, type DayLessonProps } from './DayLesson';
import { dayLabel } from '@/calendar/lib/week';

interface AgendaDayViewProps extends Omit<DayLessonProps, 'lesson'> {
  day: AgendaDay;
  /** Today on the Riyadh calendar. */
  today: boolean;
  /** The day's faint availability line (agenda.availabilityLine), or null. */
  available: string | null;
}

/** A day without lessons stays, light, so the week reads whole. */
export function AgendaDayView({ day, today, available, ...row }: AgendaDayViewProps) {
  const { color } = useTheme();
  const empty = day.lessons.length === 0;
  const faint = { fontFamily: type.ui[400], fontSize: type.size.xs, lineHeight: type.lineHeight(type.size.xs), color: color.ink3 };
  return (
    <View
      style={{
        gap: 4,
        paddingTop: 12,
        paddingBottom: 4,
        paddingStart: today ? 10 : 0,
        borderStartWidth: today ? 3 : 0,
        borderStartColor: color.goldSoft,
      }}
    >
      <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: 8 }}>
        <AppText
          accessibilityRole="header"
          style={{
            fontFamily: type.ui[empty && !today ? 500 : 700],
            fontSize: type.size.sm,
            lineHeight: type.lineHeight(type.size.sm),
            color: empty && !today ? color.ink3 : color.ink,
          }}
        >
          {dayLabel(day.date)}
        </AppText>
        {today ? (
          <AppText style={{ fontFamily: type.ui[500], fontSize: type.size['2xs'], lineHeight: 20, color: color.ink2 }}>
            {t.schedule.today}
          </AppText>
        ) : null}
      </View>
      {available ? <AppText style={faint}>{available}</AppText> : null}
      {empty ? <AppText style={faint}>{t.schedule.noLessons}</AppText> : null}
      <InsetGroup>
        {day.lessons.map((lesson) => (
          <DayLesson key={lesson.id} lesson={lesson} {...row} />
        ))}
      </InsetGroup>
    </View>
  );
}
