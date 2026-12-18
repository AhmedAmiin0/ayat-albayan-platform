import type { ThreadView } from '@ab/shared';
import { formatPhone } from '@ab/core';
import { useId } from 'react';
import { Ltr, t } from '@ab/web-kit';
import { threadTitle } from '@/features/messaging/inbox/format';
import { useMaySend } from '@/features/messaging/inbox/shared/may-send';
import { showsPhone, useInboxMode } from '@/features/messaging/inbox/shared/mode';

export interface ForwardListProps {
  threads: ThreadView[];
  /** Picked numbers → the name shown (null: unnamed), in pick order. */
  picked: ReadonlyMap<string, string | null>;
  /** The cap (FORWARD_MAX_TARGETS) is reached: the unpicked rows are disabled. */
  full: boolean;
  /** Chats past their 24 h window cannot be picked (multi-select), not only flagged. */
  lockClosed?: boolean;
  onToggle: (thread: ThreadView) => void;
}

/** One chat: its whole 44px row toggles the checkbox; where a text cannot go a hint (the server decides). */
function Row({
  thread: th,
  checked,
  disabled,
  lockClosed,
  onToggle,
}: {
  thread: ThreadView;
  checked: boolean;
  disabled: boolean;
  lockClosed: boolean;
  onToggle: () => void;
}) {
  const hintId = useId();
  const mode = useInboxMode();
  const phone = showsPhone(mode);
  const may = useMaySend(th);
  return (
    <li>
      <label className="flex min-h-11 cursor-pointer items-center gap-3 rounded-md px-2 py-1.5 hover:bg-sunk has-[:disabled]:cursor-not-allowed has-[:disabled]:opacity-50">
        <input
          type="checkbox"
          checked={checked}
          disabled={disabled || (lockClosed && !may)}
          aria-describedby={may ? undefined : hintId}
          onChange={onToggle}
          className="size-4 shrink-0 accent-[var(--lapis)]"
        />
        <span className="min-w-0 flex-1">
          <span className="flex min-w-0 items-baseline gap-2">
            <span className="min-w-0 truncate text-sm font-semibold text-ink" dir="auto">
              {threadTitle(th, mode)}
            </span>
            {phone && th.display_name && <Ltr className="shrink-0 text-2xs text-ink-3">{formatPhone(th.phone_e164)}</Ltr>}
          </span>
          {!may && (
            <span id={hintId} className="block text-2xs text-ink-2">
              {lockClosed ? t.crm.inbox.select.windowPassed : t.inbox.forward.skip.session_closed}
            </span>
          )}
        </span>
      </label>
    </li>
  );
}

/** The picker's chats, recent first (the GET /threads order), each with its checkbox. */
export function ForwardList(props: ForwardListProps) {
  const { threads, picked, full, lockClosed = false, onToggle } = props;
  return (
    <ul className="grid gap-0.5">
      {threads.map((th) => {
        const checked = picked.has(th.phone_e164);
        return (
          <Row
            key={th.phone_e164}
            thread={th}
            checked={checked}
            disabled={full && !checked}
            lockClosed={lockClosed}
            onToggle={() => onToggle(th)}
          />
        );
      })}
    </ul>
  );
}
