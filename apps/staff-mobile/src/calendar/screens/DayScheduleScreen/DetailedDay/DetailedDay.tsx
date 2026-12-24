import type { ReactElement } from 'react';
import { SectionList } from 'react-native';
import { EmptyState, ErrorState, Note, space, t } from '@ab/mobile-kit';
import { AgendaItemRow } from '@/calendar/agenda/AgendaItemRow';
import { AgendaLessonRow } from '@/calendar/agenda/AgendaLessonRow';
import { LessonLead } from '@/calendar/agenda/LessonLead';
import { itemKey } from '@/calendar/overview/overview';
import { ScheduleFilters } from '@/calendar/overview/ScheduleFilters';
import { TeacherHeader } from '@/calendar/overview/TeacherHeader';
import type { EmptyKind } from '@/calendar/screens/DayScheduleScreen/day-schedule.helpers';
import type { DetailedDayProps } from './DetailedDay.types';

const EMPTY: Record<EmptyKind, (retry: () => void) => ReactElement> = {
  loading: () => <Note>{t.common.loading}</Note>,
  none: () => <EmptyState title={t.booking.noTeachers} />,
  error: (retry) => <ErrorState onRetry={retry} />,
};

/** R-SCH-01, R-TCH-02: every teacher even with nothing booked, the day by teacher. */
export function DetailedDay({ s }: DetailedDayProps) {
  return (
    <SectionList
      style={{ flex: 1 }}
      contentContainerStyle={{ paddingBottom: space[5] + s.inset }}
      // Android defaults to false: the teacher stays on top while their day scrolls.
      stickySectionHeadersEnabled
      ListHeaderComponent={<ScheduleFilters days={s.days} date={s.date} onDate={s.setDate} />}
      sections={s.agendas.map((a) => ({ key: a.teacher.id, agenda: a, data: a.items }))}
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
      onRefresh={() => void s.overview.refetch()}
      ListEmptyComponent={EMPTY[s.empty](() => void s.overview.refetch())}
    />
  );
}
