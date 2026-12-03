import { t, Button, ErrorLine } from '@ab/mobile-kit';
import { Note } from '@/core/ui/feedback/Note';
import { ListCheckRow } from '@/inbox/lists/components/ListCheckRow';
import { ListNameForm } from '@/inbox/lists/components/ListNameForm';
import { ListSheet } from '@/inbox/lists/components/ListSheet';
import type { ThreadListsSheetProps } from './ThreadListsSheet.types';
import { useThreadListsSheet } from './use-thread-lists-sheet';

export function ThreadListsSheet(props: ThreadListsSheetProps) {
  const s = useThreadListsSheet(props);
  return (
    <ListSheet open={props.open} title={t.inbox.lists.chatLists} onClose={s.close}>
      {s.loading ? <Note>{t.common.loading}</Note> : null}
      {s.loadFailed ? <ErrorLine message={t.inbox.lists.loadError} /> : null}
      {s.empty ? <Note>{t.inbox.lists.none}</Note> : null}
      {s.lists.map((list) => (
        <ListCheckRow
          key={list.id}
          list={list}
          checked={s.isMember(list)}
          onToggle={() => s.toggleList(list)}
        />
      ))}
      {s.saveFailed ? <ErrorLine message={t.inbox.lists.saveError} /> : null}
      {s.adding ? (
        <ListNameForm
          submitLabel={t.inbox.lists.create}
          onSubmit={s.createAndAdd}
          busy={s.create.isPending}
          error={s.createError}
        />
      ) : (
        <Button variant="secondary" label={`＋ ${t.inbox.lists.new}`} onPress={s.startAdding} />
      )}
    </ListSheet>
  );
}
