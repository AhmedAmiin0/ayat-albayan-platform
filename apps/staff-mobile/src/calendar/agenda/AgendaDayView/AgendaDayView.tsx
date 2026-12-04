import { View } from 'react-native';
import { t, type, useTheme, AppText, InsetGroup } from '@ab/mobile-kit';
import { AgendaLessonRow } from '@/calendar/agenda/AgendaLessonRow';
import { AgendaDayHeader } from './AgendaDayHeader';
import type { AgendaDayViewProps } from './AgendaDayView.types';

/** A day without lessons stays, light, so the week reads whole. */
export function AgendaDayView({ day, today, available, onReschedule, onEditTime,
  onOpen }: AgendaDayViewProps) {
  const { color } = useTheme();
  const empty = day.lessons.length === 0;
  const faint = { fontFamily: type.ui[400], fontSize: type.size.xs,
    lineHeight: type.lineHeight(type.size.xs), color: color.ink3 };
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
      <AgendaDayHeader date={day.date} today={today} quiet={empty && !today} />
      {available ? <AppText style={faint}>{available}</AppText> : null}
      {empty ? <AppText style={faint}>{t.schedule.noLessons}</AppText> : null}
      <InsetGroup>
        {day.lessons.map((lesson) => (
          <AgendaLessonRow key={lesson.id} lesson={lesson} onReschedule={onReschedule}
            onEditTime={onEditTime} onOpen={onOpen} />
        ))}
      </InsetGroup>
    </View>
  );
}
