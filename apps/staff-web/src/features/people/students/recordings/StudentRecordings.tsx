import type { UserRole } from '@ab/catalog';
import { Button, EmptyState, FormAlert, Pager, ListSkeleton, ApiError, t } from '@ab/web-kit';
import { RecordingFiltersBar } from './RecordingFiltersBar';
import { StudentRecordingRow } from './StudentRecordingRow';
import { useStudentRecordings } from './use-student-recordings';

const R = t.studentRecordings;

/** `role` decides who may delete. */
export function StudentRecordings({ studentId, role }: { studentId: string; role: UserRole }) {
  const { filters, change, list, setPage, filtered, teacherChoices } = useStudentRecordings(
    studentId,
    role,
  );

  if (list.isError && list.error instanceof ApiError && list.error.status === 403) return null;
  return (
    <section aria-labelledby={`recordings-${studentId}`} className="mb-6 grid gap-2">
      <div>
        <h3 id={`recordings-${studentId}`} className="font-display text-h3 font-bold">
          {R.title}
        </h3>
        <p className="text-xs text-ink-3">{R.hint}</p>
      </div>
      <RecordingFiltersBar value={filters} onChange={change} teachers={teacherChoices} />
      {list.isPending && <ListSkeleton />}
      {list.isError && (
        <FormAlert>
          {R.error}{' '}
          <Button type="button" variant="secondary" size="sm" onClick={() => void list.refetch()}>
            {R.retry}
          </Button>
        </FormAlert>
      )}
      {list.data?.total === 0 && <EmptyState title={filtered ? R.emptyFiltered : R.empty} />}
      {list.data && list.data.total > 0 && (
        <>
          <ul aria-label={R.title} className={list.isPlaceholderData ? 'opacity-60' : undefined}>
            {list.data.items.map((rec) => (
              <StudentRecordingRow key={rec.id} rec={rec} role={role} />
            ))}
          </ul>
          <Pager
            page={list.data.page}
            total={list.data.total}
            pageSize={list.data.pageSize}
            onPage={setPage}
          />
        </>
      )}
    </section>
  );
}
