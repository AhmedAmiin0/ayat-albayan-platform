import { SectionList } from 'react-native';
import { AgendaItemRow } from '@/calendar/agenda/AgendaItemRow';
import { itemKey } from '@/calendar/overview/overview';
import { TeacherHeader } from '@/calendar/overview/TeacherHeader';
import type { DayScheduleState } from '@/calendar/screens/DayScheduleScreen/DayScheduleScreen.types';
import { DayLessonRow } from './DayLessonRow';
import { DayListEmpty } from './DayListEmpty';
import { DayListFilters } from './DayListFilters';
import { keyboardScroll } from './keyboard-scroll';

export function DayAgendaList({ s }: { s: DayScheduleState }) {
  return (
    <SectionList
      style={{ flex: 1 }}
      contentContainerStyle={{ paddingBottom: 24 + s.inset }}
      // The cancel reason is typed inside the list: it scrolls above the keyboard, taps land.
      renderScrollComponent={keyboardScroll}
      // Android defaults to false: the teacher stays on top while their day scrolls.
      stickySectionHeadersEnabled
      ListHeaderComponent={<DayListFilters s={s} />}
      sections={s.sections}
      keyExtractor={itemKey}
      renderSectionHeader={({ section }) => (
        <TeacherHeader agenda={section.agenda} showWindows={s.view === 'day'} />
      )}
      renderItem={({ item }) => (
        <AgendaItemRow
          item={item}
          lessonRow={(lesson) => <DayLessonRow key={lesson.id} s={s} lesson={lesson} />}
        />
      )}
      refreshing={s.overview.isRefetching}
      onRefresh={s.refetch}
      ListEmptyComponent={<DayListEmpty s={s} />}
    />
  );
}
