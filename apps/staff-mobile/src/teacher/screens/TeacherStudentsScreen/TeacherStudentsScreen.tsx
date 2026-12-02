import type { TeacherStudentKind, TeacherStudentView } from '@ab/shared';
import {
  EmptyState,
  ErrorState,
  type FilterPill,
  FilterPills,
  Screen,
  ScreenHeader,
  t,
  LazyList,
} from '@ab/mobile-kit';
import { Note } from '@/core/ui/feedback/Note';
import { ReportsEntry } from '@/teacher/components/ReportsEntry';
import { StudentRow } from '@/teacher/components/StudentRow';
import { useTeacherStudentsScreen } from './use-teacher-students-screen';

const kinds = (): FilterPill<TeacherStudentKind>[] => [
  { value: 'subscribed', label: t.teacherStudents.subscribed },
  { value: 'trial', label: t.teacherStudents.trial },
];

const keyOf = (s: TeacherStudentView) => s.id;

interface StudentsEmptyProps {
  kind: TeacherStudentKind;
  loaded: boolean;
  failed: boolean;
  retry: () => void;
}

function StudentsEmpty({ kind, loaded, failed, retry }: StudentsEmptyProps) {
  const s = t.teacherStudents;
  if (loaded) return <EmptyState title={kind === 'trial' ? s.emptyTrial : s.emptySubscribed} />;
  return failed ? (
    <ErrorState message={s.loadFailed} onRetry={retry} />
  ) : (
    <Note>{t.common.loading}</Note>
  );
}

/** Subscribed and trial never mixed (R-TCH-03); no phone, guardian or money. */
export function TeacherStudentsScreen() {
  const s = useTeacherStudentsScreen();
  return (
    <Screen list>
      <ScreenHeader title={t.teacherStudents.title} size="h2" connecting count={s.shown?.length} />
      <ReportsEntry />
      <FilterPills
        items={kinds()}
        value={s.kind}
        onChange={s.setKind}
        accessibilityLabel={t.teacherStudents.kinds}
      />
      <LazyList
        data={s.shown ?? []}
        keyExtractor={keyOf}
        renderItem={({ item }) => <StudentRow student={item} tz={s.tz} />}
        refreshing={s.refreshing}
        onRefresh={s.onRefresh}
        ListEmptyComponent={
          <StudentsEmpty kind={s.kind} loaded={s.loaded} failed={s.failed} retry={s.retry} />
        }
      />
    </Screen>
  );
}
