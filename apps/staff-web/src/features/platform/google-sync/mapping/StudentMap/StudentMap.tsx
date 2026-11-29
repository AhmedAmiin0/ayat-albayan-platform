import { Pager, SearchInput, t } from '@ab/web-kit';
import { BlockSkeleton, GoogleBlock, LoadError } from '@/features/platform/google-sync/GoogleBlock';
import { StudentRow } from '@/features/platform/google-sync/mapping/StudentRow';
import { STUDENT_PAGE_SIZE } from './student-pages';
import type { StudentMapProps } from './StudentMap.types';
import { useStudentMap } from './use-student-map';

export function StudentMap({ onNote }: StudentMapProps) {
  const m = useStudentMap();
  return (
    <GoogleBlock title={t.googleSync.students.title} hint={t.googleSync.students.hint}>
      <SearchInput
        aria-label={t.googleSync.students.search}
        placeholder={t.googleSync.students.search}
        value={m.text}
        onChange={(e) => m.onText(e.target.value)}
      />
      {m.list.isPending && <BlockSkeleton />}
      {m.list.isError && (
        <LoadError message={t.googleSync.loadError} onRetry={() => void m.list.refetch()} />
      )}
      {m.list.data?.length === 0 && (
        <p className="text-sm text-ink-3">{t.googleSync.students.empty}</p>
      )}
      {m.total > 0 && (
        <ul
          aria-label={t.googleSync.students.title}
          aria-busy={m.list.isFetching}
          className="grid divide-y divide-rule border-y border-rule"
        >
          {m.current.rows.map((row) => (
            <StudentRow key={row.student_id} row={row} onNote={onNote} />
          ))}
        </ul>
      )}
      <Pager
        page={m.current.shown}
        total={m.total}
        pageSize={STUDENT_PAGE_SIZE}
        onPage={m.setPage}
      />
    </GoogleBlock>
  );
}
