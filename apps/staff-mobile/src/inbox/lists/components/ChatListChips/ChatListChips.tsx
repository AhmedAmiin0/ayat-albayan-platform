import type { ChatList } from '@ab/shared';
import { ScrollView } from 'react-native';
import { t } from '@ab/mobile-kit';
import { Note } from '@/core/ui/feedback/Note';
import { AutoListNote } from '@/inbox/lists/components/AutoListNote';
import { CreateListSheet } from '@/inbox/lists/components/CreateListSheet';
import { EditListSheet } from '@/inbox/lists/components/EditListSheet';
import { ListChip } from '@/inbox/lists/components/ListChip';
import type { ChatListChipsProps } from './ChatListChips.types';
import { useRowLists } from './use-row-lists';

interface ListExtrasProps {
  active: ChatList | undefined;
  loadError: boolean;
  creating: boolean;
  editing: ChatList | null;
  onCreated: (list: ChatList) => void;
  onClose: () => void;
}

/** Under the row, for list holders only: the auto list's note, the quiet load error, the sheets. */
function ListExtras({ active, loadError, creating, editing, onCreated, onClose }: ListExtrasProps) {
  return (
    <>
      {active?.auto_rule ? <AutoListNote rule={active.auto_rule} /> : null}
      {loadError ? <Note>{t.inbox.lists.loadError}</Note> : null}
      <CreateListSheet open={creating} onClose={onClose} onCreated={onCreated} />
      <EditListSheet list={editing} onClose={onClose} />
    </>
  );
}

/** docs/22 §5: lists need inbox.lists outside teacher mode; loading never blocks the chats. */
export function ChatListChips(props: ChatListChipsProps) {
  const { value, onChange, children } = props;
  const { allowed, query, lists, listId, gone, ...sheets } = useRowLists(props);
  const { creating, setCreating, editing, setEditing, close } = sheets;
  return (
    <>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        accessibilityRole="tablist"
        accessibilityLabel={t.inbox.filterRow}
        style={{ flexGrow: 0, flexShrink: 0 }}
        // 6 + 32 + 6 = 44pt, so each chip's 6pt hitSlop stays inside (a ScrollView clips touches).
        contentContainerStyle={{ gap: 8, paddingVertical: 6 }}
      >
        <ListChip label={t.inbox.filterAll} selected={value === 'all' || gone} onPress={() => onChange('all')} />
        <ListChip label={t.inbox.filterUnread} selected={value === 'unread'} onPress={() => onChange('unread')} />
        {lists.map((list) => (
          <ListChip
            key={list.id}
            label={list.name}
            selected={list.id === listId}
            onPress={() => onChange({ list: list.id })}
            onEdit={() => setEditing(list)}
          />
        ))}
        {children}
        {allowed ? <ListChip action label="＋" name={t.inbox.lists.new} onPress={() => setCreating(true)} /> : null}
      </ScrollView>
      {allowed ? (
        <ListExtras
          active={lists.find((l) => l.id === listId)}
          loadError={query.isError && !query.data}
          creating={creating}
          editing={editing}
          onCreated={(list) => onChange({ list: list.id })}
          onClose={close}
        />
      ) : null}
    </>
  );
}
