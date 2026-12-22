import type { LessonView } from '@ab/schedule';
import { router } from 'expo-router';
import type { ReactElement } from 'react';
import { SectionList } from 'react-native';
import { t, BackButton, EmptyState, ErrorState, Screen, ScreenHeader, Notice } from '@ab/mobile-kit';
import { Note } from '@/core/ui/feedback/Note';
import { FilterButton, FilterChips } from '@/core/ui/filters';
import { AgendaItemRow } from '@/calendar/agenda/AgendaItemRow';
import { AgendaLessonRow } from '@/calendar/agenda/AgendaLessonRow';
import { LessonLead } from '@/calendar/agenda/LessonLead';
import { itemKey } from '@/calendar/overview/overview';
import { ScheduleFilters } from '@/calendar/overview/ScheduleFilters';
import { SchedulePeriod } from '@/calendar/overview/SchedulePeriod';
import { TeacherHeader } from '@/calendar/overview/TeacherHeader';
import type { EmptyKind } from './day-schedule.helpers';
import { ScheduleSheets } from './ScheduleSheets';
import { useDayScheduleScreen } from './use-day-schedule-screen';

interface DayScheduleScreenProps {
  back?: boolean;
  initialDate?: string;
}

const EMPTY: Record<EmptyKind, (retry: () => void) => ReactElement> = {
  loading: () => <Note>{t.common.loading}</Note>,
  none: () => <EmptyState title={t.booking.noTeachers} />,
  error: (retry) => <ErrorState onRetry={retry} />,
};

/** R-SCH-01, R-TCH-02: every teacher even with nothing booked; fetched once per week. */
export function DayScheduleScreen({ back = false, initialDate }: DayScheduleScreenProps) {
  const s = useDayScheduleScreen(initialDate);
  const lessonRow = (lesson: LessonView) => (
    <AgendaLessonRow
      key={lesson.id}
      lesson={lesson}
      onReschedule={s.setMoving}
      lead={<LessonLead lesson={lesson} action={s.action} />}
      onOpen={s.details.open}
    />
  );
  const refetch = () => void s.overview.refetch();
  return (
    <Screen list>
      <ScreenHeader
        title={t.schedule.nav}
        subtitle={s.subtitle}
        leading={back ? <BackButton onPress={() => router.back()} /> : undefined}
        trailing={<FilterButton count={s.filters.count} onPress={s.filters.show} />}
      />
      <SchedulePeriod
        view={s.view}
        date={s.date}
        today={s.today}
        onDate={s.setDate}
        onView={s.setView}
      />
      <FilterChips chips={s.filters.chips} />
      {s.action.notice ? <Notice message={s.action.notice} /> : null}
      <SectionList
        style={{ flex: 1 }}
        contentContainerStyle={{ paddingBottom: 24 + s.inset }}
        // Android defaults to false: the teacher stays on top while their day scrolls.
        stickySectionHeadersEnabled
        ListHeaderComponent={<ScheduleFilters days={s.days} date={s.date} onDate={s.setDate} />}
        sections={s.agendas.map((a) => ({ key: a.teacher.id, agenda: a, data: a.items }))}
        keyExtractor={itemKey}
        renderSectionHeader={({ section }) => (
          <TeacherHeader agenda={section.agenda} showWindows={s.view === 'day'} />
        )}
        renderItem={({ item }) => <AgendaItemRow item={item} lessonRow={lessonRow} />}
        refreshing={s.overview.isRefetching}
        onRefresh={refetch}
        ListEmptyComponent={EMPTY[s.empty](refetch)}
      />
      <ScheduleSheets {...s} />
    </Screen>
  );
}
