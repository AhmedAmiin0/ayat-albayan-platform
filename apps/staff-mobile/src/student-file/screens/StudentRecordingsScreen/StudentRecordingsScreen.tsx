import type { StudentRecordingView } from '@ab/schedule';
import {
  BackButton,
  EmptyState,
  ErrorState,
  LazyList,
  Screen,
  ScreenHeader,
  t,
} from '@ab/mobile-kit';
import { Note } from '@/core/ui/feedback/Note';
import { RecordingFiltersBar } from '@/student-file/recordings/RecordingFiltersBar';
import { ListEmptySlot } from '@/core/ui/feedback/ListEmptySlot';
import { useStudentName } from '@/ops/reports/use-student-name';
import { useTeacherMe } from '@/teacher/lib/queries';
import { recordingsName } from './recordings-screen.helpers';
import { useStudentRecordingsScreen } from './use-student-recordings-screen';

const R = t.mobileStudentFile.recordings;
const keyOf = (r: StudentRecordingView) => r.id;

/** Teachers see their own tz and no delete; controls follow recordings.manage, as the API. */
export function StudentRecordingsScreen({ admin = true }: { admin?: boolean }) {
  const { id, readable, filters, setFilters, list, count, emptyTitle, teachers, renderItem, back } =
    useStudentRecordingsScreen(admin);
  const own = useTeacherMe(!admin).data?.students;
  const name = recordingsName(useStudentName(id, admin), own, id);
  return (
    <Screen list>
      <ScreenHeader
        title={R.title}
        size="h2"
        connecting
        count={count}
        subtitle={name}
        leading={<BackButton onPress={back} />}
      />
      {readable ? (
        <>
          <RecordingFiltersBar value={filters} onChange={setFilters} teachers={teachers} />
          {list.isError && list.data ? <Note>{R.error}</Note> : null}
          <LazyList
            paged={list}
            keyExtractor={keyOf}
            renderItem={renderItem}
            ListHeaderComponent={<Note>{R.hint}</Note>}
            ListFooterComponent={list.isFetchingNextPage ? <Note>{R.loadingMore}</Note> : null}
            ListEmptyComponent={
              <ListEmptySlot
                loaded={list.data !== undefined}
                failed={list.isError}
                empty={<EmptyState title={emptyTitle} />}
                error={<ErrorState onRetry={list.refresh} message={R.error} />}
              />
            }
          />
        </>
      ) : null}
    </Screen>
  );
}
