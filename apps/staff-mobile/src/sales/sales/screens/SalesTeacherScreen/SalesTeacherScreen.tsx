import { BackButton, FilterPills, Screen, ScreenHeader, t } from '@ab/mobile-kit';
import { KIND_EMPTY } from '@/students/list/student-kinds';
import { teacherLabel, teacherSubtitle } from '@/sales/sales/lib/sales-text';
import { TeacherOverviewTab } from '@/sales/sales/teacher/TeacherOverviewTab';
import { StudentsTab } from './StudentsTab';
import { TeacherPending } from './TeacherPending';
import type { TeacherTab } from './SalesTeacherScreen.types';
import { useSalesTeacherScreen } from './use-sales-teacher-screen';

const TABS: readonly TeacherTab[] = ['students', 'schedule', 'attendance'];

/** A row opens the student's details in either tree; the next lesson shows in Riyadh time. */
export function SalesTeacherScreen() {
  const s = useSalesTeacherScreen();
  const back = <BackButton onPress={s.back} />;
  const teacher = s.teacher;
  if (!teacher)
    return (
      <TeacherPending
        back={back}
        failed={s.list.isError}
        loaded={s.list.data !== undefined}
        onRetry={s.retry}
      />
    );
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
        value={s.tab}
        onChange={s.setTab}
        accessibilityLabel={t.sales.teachers.tabsLabel}
      />
      {s.tab === 'students' ? (
        <StudentsTab
          teacher={teacher}
          name={name}
          kind={s.kind}
          onKind={s.setKind}
          rows={s.rows}
          emptyTitle={
            teacher.students.length === 0 ? t.sales.teachers.noStudents : KIND_EMPTY[s.kind]
          }
          cycle={s.cycle}
          tz={s.tz}
          onOpen={s.openStudent}
        />
      ) : (
        <TeacherOverviewTab teacherId={teacher.id} view={s.tab} />
      )}
    </Screen>
  );
}
