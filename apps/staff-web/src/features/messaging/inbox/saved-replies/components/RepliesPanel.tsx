import type { SavedReply } from '@ab/shared';
import { useRef } from 'react';
import { t } from '@ab/web-kit';
import { MineActions } from './MineActions';
import { PanelHead } from '@/features/messaging/inbox/saved-replies/panel/PanelHead';
import { ReplyOptions } from './ReplyOptions';
import { RepliesEmpty } from './RepliesEmpty';
import { useOutsideClose } from '@/features/messaging/inbox/saved-replies/panel/use-outside-close';
import type { RepliesPicker } from '@/features/messaging/inbox/saved-replies/hooks/use-replies-picker';

const S = t.savedReplies;

export interface RepliesPanelProps {
  picker: RepliesPicker;
  /** The listbox id: the composer's aria-controls while «/» drives it. */
  listId: string;
  onAdd: () => void;
  onEdit: (reply: SavedReply) => void;
  onDelete: (reply: SavedReply) => void;
}

/** Managing applies to her own replies, opened by the button. */
const isManaging = (picker: RepliesPicker): boolean =>
  !picker.bySlash && picker.manage && picker.tab === 'mine';

/** A press outside the composer closes it; picking only fills the box. */
export function RepliesPanel({ picker, listId, onAdd, onEdit, onDelete }: RepliesPanelProps) {
  const { list, keys } = picker;
  const ref = useRef<HTMLElement>(null);
  useOutsideClose(ref, picker.dismiss);
  const managing = isManaging(picker);
  return (
    <section
      ref={ref}
      aria-label={S.title}
      className="grid gap-1 overflow-hidden rounded-lg border border-rule bg-raised pb-1 shadow-pop"
      // After «/» the box drives the list: a click in it keeps the box's focus (↑ ↓ Enter Esc).
      onMouseDown={picker.bySlash ? (e) => e.preventDefault() : undefined}
    >
      {!picker.bySlash && <PanelHead picker={picker} listId={listId} />}
      {list.length ? (
        <ReplyOptions
          {...{
            id: listId,
            replies: list,
            query: picker.query,
            active: keys.active,
            onActive: keys.setActive,
            onPick: picker.pick,
          }}
          manage={managing ? { onEdit, onDelete } : undefined}
        />
      ) : (
        <RepliesEmpty picker={picker} />
      )}
      <div className="flex flex-wrap items-center gap-2 px-2 empty:hidden">
        {managing && <MineActions onAdd={onAdd} />}
        <span className="ms-auto hidden text-2xs text-ink-3 pointer-fine:inline">
          {S.keyboardHint}
        </span>
      </div>
    </section>
  );
}
