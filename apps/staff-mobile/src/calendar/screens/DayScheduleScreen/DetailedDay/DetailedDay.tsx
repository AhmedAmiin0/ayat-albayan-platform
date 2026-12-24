import { SectionList } from 'react-native';
import { space } from '@ab/mobile-kit';
import { AgendaItemRow } from '@/calendar/agenda/AgendaItemRow';
import { AgendaLessonRow } from '@/calendar/agenda/AgendaLessonRow';
import { LessonLead } from '@/calendar/agenda/LessonLead';
import { itemKey } from '@/calendar/overview/overview';
import { ScheduleFilters } from '@/calendar/overview/ScheduleFilters';
import { TeacherHeader } from '@/calendar/overview/TeacherHeader';
import { DETAILED_EMPTY } from './detailed-day.views';
import type { DetailedDayProps } from './DetailedDay.types';
import { detailedDay } from './detailed-day.helpers';

/** R-SCH-01, R-TCH-02: every teacher even with nothing booked, the day by teacher. */
export function DetailedDay({ s }: DetailedDayProps) {
  const { sections, refresh } = detailedDay(s);
  return (
    <SectionList
      style={{ flex: 1 }}
      contentContainerStyle={{ paddingBottom: space[5] + s.inset }}
      // Android defaults to false: the teacher stays on top while their day scrolls.
      stickySectionHeadersEnabled
      ListHeaderComponent={<ScheduleFilters days={s.days} date={s.date} onDate={s.setDate} />}
      sections={sections}
      keyExtractor={itemKey}
      renderSectionHeader={({ section }) => <TeacherHeader agenda={section.agenda} showWindows />}
      renderItem={({ item }) => (
        <AgendaItemRow
          item={item}
          lessonRow={(lesson) => (
            <AgendaLessonRow
              key={lesson.id}
              lesson={lesson}
              onReschedule={s.setMoving}
              lead={<LessonLead lesson={lesson} action={s.action} />}
              onOpen={s.details.open}
            />
          )}
        />
      )}
      refreshing={s.overview.isRefetching}
      onRefresh={refresh}
      ListEmptyComponent={DETAILED_EMPTY[s.empty](refresh)}
    />
  );
}
