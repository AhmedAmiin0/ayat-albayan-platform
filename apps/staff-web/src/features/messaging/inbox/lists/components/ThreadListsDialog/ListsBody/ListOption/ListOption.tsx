import { t } from '@ab/web-kit';
import { AutoListChip } from '@/features/messaging/inbox/lists/components/AutoListNote';
import type { ListOptionProps } from './ListOption.types';

const L = t.inbox.lists;

/** One list the chat can join or leave; an automatic list names its rule. */
export function ListOption({ list: l, checked, onToggle }: ListOptionProps) {
  return (
    <li>
      <label className="flex min-h-11 cursor-pointer items-center gap-3 rounded-md border border-rule px-3 py-1.5 text-sm hover:bg-sunk sm:min-h-10">
        <input
          type="checkbox"
          checked={checked}
          onChange={(e) => onToggle(l.id, e.target.checked)}
          aria-label={l.name}
          aria-describedby={l.auto_rule ? `auto-chip-${l.id} auto-${l.id}` : undefined}
          className="size-4 shrink-0 accent-[var(--lapis)]"
        />
        <span className="grid min-w-0 flex-1 gap-0.5">
          <span className="flex min-w-0 items-center gap-2">
            <span className="min-w-0 truncate">{l.name}</span>
            {l.auto_rule && <AutoListChip id={`auto-chip-${l.id}`} />}
          </span>
          {l.auto_rule && (
            <span id={`auto-${l.id}`} className="text-xs text-ink-3">
              {L.autoRule[l.auto_rule]}
            </span>
          )}
        </span>
      </label>
    </li>
  );
}
