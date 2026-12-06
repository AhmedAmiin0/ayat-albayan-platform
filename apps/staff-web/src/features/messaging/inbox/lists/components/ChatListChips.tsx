import type { ChatList } from '@ab/shared';
import { Button, Icon, t, cn } from '@ab/web-kit';
import { CHIP_CLASS, ListChip } from './ListChip';
import { listLabel } from '@/features/messaging/inbox/lists/lib/list-label';

const L = t.inbox.lists;

export interface ChatListChipsProps {
  lists: readonly ChatList[];
  /** Undefined means all chats. */
  active: string | undefined;
  onPick: (list: string | undefined) => void;
  onNew: () => void;
  onEdit: () => void;
}

/** The chips wrap onto more lines, so every list stays in view and the page never widens (#120). */
export function ChatListChips({ lists, active, onPick, onNew, onEdit }: ChatListChipsProps) {
  const current = lists.find((l) => l.id === active);
  return (
    <div className="mb-3 flex min-w-0 items-center gap-1">
      <ul aria-label={L.rowLabel} className="flex min-w-0 flex-1 flex-wrap items-center gap-1.5 p-1">
        <li className="shrink-0">
          <ListChip pressed={!current} onClick={() => onPick(undefined)}>
            {L.all}
          </ListChip>
        </li>
        {lists.map((l) => (
          <li key={l.id} className="shrink-0">
            <ListChip pressed={l.id === current?.id} onClick={() => onPick(l.id)}>
              <span className="max-w-40 truncate">{listLabel(l.name)}</span>
              <span className="text-ink-3 tabular-nums">{l.count}</span>
            </ListChip>
          </li>
        ))}
        <li className="shrink-0">
          <button type="button" onClick={onNew} className={cn(CHIP_CLASS, 'border-dashed border-rule-strong bg-transparent font-semibold text-lapis')}>
            <Icon name="plus" className="size-3.5" />
            {L.new}
          </button>
        </li>
      </ul>
      {current && (
        <Button type="button" size="sm" variant="ghost" className="shrink-0" onClick={onEdit} aria-label={L.editNamed.replace('{name}', listLabel(current.name))}>
          <Icon name="sliders" />
          <span className="max-sm:sr-only">{L.edit}</span>
        </Button>
      )}
    </div>
  );
}
