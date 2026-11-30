import { statusParamOfKind, type StudentListKind } from '@ab/shared';
import { useState, type ReactNode } from 'react';
import { t, Button, ErrorState, FilterPills, InsetGroup, Section } from '@ab/mobile-kit';
import { NO_FILTERS } from '@/students/list/student-filters';
import { KIND_EMPTY, kindCounts, kindPills, presetKind } from '@/students/list/student-kinds';
import { StudentRow } from '@/students/list/StudentRow';
import { useStatusCounts, useStudentList } from '@/students/list/use-student-list-data';
import { Note } from '@/core/ui/feedback/Note';
import { queryPhase, type QueryPhase } from '@/core/lib/query-phase';

const L = t.studentLists;

interface TeacherStudentsSectionProps {
  teacherId: string;
  /** Absent opens on subscribed students. */
  status?: string;
}

/** The trial count is new, trial and pending_subscription; the web panel differs, undecided. */
export function TeacherStudentsSection({ teacherId, status }: TeacherStudentsSectionProps) {
  const [kind, setKind] = useState<StudentListKind>(() => presetKind(status));
  const counts = useStatusCounts({ ...NO_FILTERS, teacher: teacherId });
  const list = useStudentList({ teacher: teacherId, status: statusParamOfKind(kind) }, 50);
  const phase = queryPhase({
    isError: list.isError,
    hasData: list.data !== undefined,
    empty: list.items.length === 0,
  });
  const body = {
    loading: <Note>{t.common.loading}</Note>,
    error: <ErrorState onRetry={list.refresh} />,
    empty: <Note>{KIND_EMPTY[kind]}</Note>,
    ready: (
      <InsetGroup>
        {list.items.map((s) => (
          <StudentRow key={s.id} student={s} />
        ))}
      </InsetGroup>
    ),
  } satisfies Record<QueryPhase, ReactNode>;
  return (
    <Section title={L.section}>
      <FilterPills
        items={kindPills(kindCounts(counts.data))}
        value={kind}
        onChange={setKind}
        accessibilityLabel={L.kinds}
      />
      {body[phase]}
      {list.hasNextPage ? (
        <Button variant="ghost" label={t.common.more} busy={list.isFetchingNextPage} onPress={list.loadMore} />
      ) : null}
    </Section>
  );
}
