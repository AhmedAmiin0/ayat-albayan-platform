import { type SalesTeacherView, splitByStatus, type StudentListKind } from '@ab/shared';
import { studentStatusStyle } from '@ab/money';
import { router, useLocalSearchParams } from 'expo-router';
import { pushInTab } from '@/core/nav/back-within';
import { useState } from 'react';
import { ActivityIndicator } from 'react-native';
import {
  BackButton,
  EmptyState,
  ErrorState,
  FilterPills,
  ListRow,
  Screen,
  ScreenHeader,
  StatusChip,
  t,
  useTheme,
  LazyList,
} from '@ab/mobile-kit';
import { Note } from '@/core/ui/feedback/Note';
import { KIND_EMPTY } from '@/students';
import { useSalesTeachers } from '@/sales/sales/lib/sales-api';
import { SalesTeacherHeader } from '@/sales/sales/components/SalesTeacherHeader';
import { nextLessonLine, teacherLabel, teacherSubtitle } from '@/sales/sales/lib/sales-text';
import { useClockCycle, useViewerTz } from '@/core/lib/clock';
import { studentDetailsHref, useTreeBase } from '@/core/nav/tree-base';
import { TeacherOverviewTab } from '@/sales/sales/teacher/TeacherOverviewTab';

type TeacherTab = 'students' | 'schedule' | 'attendance';
const TABS: readonly TeacherTab[] = ['students', 'schedule', 'attendance'];

/** A row opens the student's details in either tree; the next lesson shows in Riyadh time. */
export function SalesTeacherScreen() {
  const cycle = useClockCycle();
  const tz = useViewerTz();
  const { color } = useTheme();
  const { id = '' } = useLocalSearchParams<{ id?: string }>();
  const list = useSalesTeachers();
  const [kind, setKind] = useState<StudentListKind>('active');
  const [tab, setTab] = useState<TeacherTab>('students');
  const base = useTreeBase();
  const teacher = list.data?.find((tc) => tc.id === id);
  const back = <BackButton onPress={() => router.back()} />;
  const rows = teacher ? splitByStatus(teacher.students, kind) : [];
  const row = ({ item }: { item: SalesTeacherView['students'][number] }) => (
    <ListRow
      onPress={() => pushInTab(studentDetailsHref(base, item.id))}
      accessibilityHint={t.sales.allStudents.detailsHint}
      title={item.name}
      meta={item.code}
      subtitle={t.enums.program[item.program]}
      tags={<Note>{nextLessonLine(item, cycle, tz)}</Note>}
      trailing={
        <StatusChip
          {...studentStatusStyle[item.status]}
          size="sm"
          label={t.enums.studentStatus[item.status]}
        />
      }
    />
  );
  if (!teacher) {
    const pending = list.data ? (
      <EmptyState title={t.common.notFound} />
    ) : (
      <ActivityIndicator
        accessibilityLabel={t.common.loading}
        color={color.lapis}
        style={{ paddingVertical: 32 }}
      />
    );
    return (
      <Screen>
        <ScreenHeader title={t.sales.teachers.title} leading={back} />
        {list.isError ? (
          <ErrorState message={t.sales.loadFailed} onRetry={() => void list.refetch()} />
        ) : (
          pending
        )}
      </Screen>
    );
  }
  const name = teacherLabel(teacher);
  return (
    <Screen>
      <ScreenHeader
        title={t.sales.teachers.detailTitle.replace('{name}', name)}
        subtitle={teacherSubtitle(teacher)}
        leading={back}
      />
      <FilterPills
        items={TABS.map((value) => ({ value, label: t.sales.teachers.tabs[value] }))}
        value={tab}
        onChange={setTab}
        accessibilityLabel={t.sales.teachers.tabsLabel}
      />
      {tab !== 'students' ? (
        <TeacherOverviewTab teacherId={teacher.id} view={tab} />
      ) : (
        <LazyList
          accessibilityLabel={t.sales.mobile.studentsOf.replace('{name}', name)}
          data={rows}
          ListHeaderComponent={
            <SalesTeacherHeader teacher={teacher} kind={kind} onKind={setKind} />
          }
          keyExtractor={(s) => s.id}
          renderItem={row}
          tabBar={false}
          endSpace={24}
          extraData={cycle}
          ListEmptyComponent={
            <EmptyState
              title={teacher.students.length === 0 ? t.sales.teachers.noStudents : KIND_EMPTY[kind]}
            />
          }
        />
      )}
    </Screen>
  );
}
