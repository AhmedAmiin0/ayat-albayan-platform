import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { Pager, SearchInput, t } from '@ab/web-kit';
import { useDebounced } from '@/features/finance/pricing/use-debounced';
import { BlockSkeleton, GoogleBlock, LoadError } from '@/features/platform/google-sync/GoogleBlock';
import { googleStudentsQuery } from '@/features/platform/google-sync/google-api';
import { StudentRow } from './StudentRow';

const s = t.googleSync.students;

/** Rows the API returns (up to 200) are paged here, so the tab stays one screen. */
export const STUDENT_PAGE_SIZE = 20;

/** Search is debounced and server side; a new search starts on the first page. */
export function StudentMap({ onNote }: { onNote: (message: string) => void }) {
  const [text, setText] = useState('');
  const q = useDebounced(text.trim(), 300);
  const [page, setPage] = useState(1);
  const list = useQuery({ ...googleStudentsQuery(q), placeholderData: keepPreviousData });
  const rows = list.data ?? [];
  const shown = Math.min(page, Math.max(1, Math.ceil(rows.length / STUDENT_PAGE_SIZE)));
  const start = (shown - 1) * STUDENT_PAGE_SIZE;
  return (
    <GoogleBlock title={s.title} hint={s.hint}>
      <SearchInput
        aria-label={s.search}
        placeholder={s.search}
        value={text}
        onChange={(e) => {
          setText(e.target.value);
          setPage(1);
        }}
      />
      {list.isPending && <BlockSkeleton />}
      {list.isError && (
        <LoadError message={t.googleSync.loadError} onRetry={() => void list.refetch()} />
      )}
      {list.data?.length === 0 && <p className="text-sm text-ink-3">{s.empty}</p>}
      {rows.length > 0 && (
        <ul
          aria-label={s.title}
          aria-busy={list.isFetching}
          className="grid divide-y divide-rule border-y border-rule"
        >
          {rows.slice(start, start + STUDENT_PAGE_SIZE).map((row) => (
            <StudentRow key={row.student_id} row={row} onNote={onNote} />
          ))}
        </ul>
      )}
      <Pager page={shown} total={rows.length} pageSize={STUDENT_PAGE_SIZE} onPage={setPage} />
    </GoogleBlock>
  );
}
