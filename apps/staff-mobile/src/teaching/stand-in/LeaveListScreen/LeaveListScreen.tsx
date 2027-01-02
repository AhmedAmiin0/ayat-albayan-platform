import { EmptyState, InsetGroup, ListRow, Note, t } from '@ab/mobile-kit';
import { ReadWait } from '@/core/ui/feedback/ReadWait';
import { RefreshPage } from '@/core/ui/layout/RefreshPage';
import { useLeaveListScreen } from './use-leave-list-screen';

/** The leaves with lessons nobody decided yet, one row each. */
export function LeaveListScreen() {
  const s = useLeaveListScreen();
  return (
    <RefreshPage
      title={t.hr.phone.lessons.title}
      onBack={s.back}
      refreshing={s.pull.refreshing}
      onRefresh={s.pull.onRefresh}
    >
      {s.state === null ? null : (
        <ReadWait state={s.state} off={t.hr.phone.lessons.off} onRetry={s.retry} />
      )}
      {s.state === null && s.rows.length === 0 ? (
        <EmptyState title={t.hr.phone.lessons.empty} />
      ) : null}
      <InsetGroup>
        {s.rows.map((row) => (
          <ListRow
            key={row.id}
            title={row.title}
            subtitle={row.left}
            tags={<Note>{row.next}</Note>}
            onPress={row.open}
          />
        ))}
      </InsetGroup>
    </RefreshPage>
  );
}
