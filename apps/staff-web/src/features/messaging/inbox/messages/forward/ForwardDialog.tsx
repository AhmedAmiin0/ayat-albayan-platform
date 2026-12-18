import type { StaffTree as InboxMode } from '@ab/client-core';
import { counted } from '@ab/core';
import {
  FORWARD_MAX_TARGETS,
  type ForwardResponse,
  type MessageView,
  type ThreadView,
} from '@ab/shared';
import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { Button, Dialog, FormAlert, SearchInput, t } from '@ab/web-kit';
import { useDebounced } from '@/features/finance/pricing/use-debounced';
import { threadsQuery } from '@/features/messaging/inbox/api/api';
import { ForwardList } from './ForwardList';
import { threadTitle } from '@/features/messaging/inbox/format';
import { showsPhone, useInboxMode } from '@/features/messaging/inbox/shared/mode';
import { useForwardSend } from './use-forward-send';

export interface ForwardDialogProps {
  /** One message, or several picked in multi-select (sent oldest first). */
  messages: readonly MessageView[];
  /** Several picked: a chat past its 24 h window cannot be picked at all. */
  many?: boolean;
  /** The chat it is in: not offered as a target. */
  from: string;
  onClose: () => void;
  /** The per-chat answer and the names the picker showed (for the toast). */
  onDone: (res: ForwardResponse, names: ReadonlyMap<string, string | null>) => void;
}

const max = String(FORWARD_MAX_TARGETS);

/** A teacher's key is an opaque ref, so the toast keeps the title she saw (a kind label). */
const pickedName = (th: ThreadView, mode: InboxMode): string | null =>
  showsPhone(mode) ? th.display_name : threadTitle(th, mode);

/**
 * One message: an out-of-window chat can be picked and the server skips it. Several: it cannot be
 * picked. Retries reuse the ids (rule 8).
 */
export function ForwardDialog(props: ForwardDialogProps) {
  const { messages, many = false, from, onClose, onDone } = props;
  const mode = useInboxMode();
  const [q, setQ] = useState('');
  const search = useDebounced(q.trim(), 300);
  const list = useQuery(threadsQuery(search ? { page: 1, q: search } : { page: 1 }));
  const [picked, setPicked] = useState<ReadonlyMap<string, string | null>>(new Map());
  const { send, submit } = useForwardSend({ messages, picked, onDone });
  const full = picked.size >= FORWARD_MAX_TARGETS;
  const toggle = (th: ThreadView) => {
    const next = new Map(picked);
    if (next.has(th.phone_e164)) next.delete(th.phone_e164);
    else if (!full) next.set(th.phone_e164, pickedName(th, mode));
    setPicked(next);
  };
  const threads = (list.data?.items ?? []).filter((th) => th.phone_e164 !== from);
  const counter = t.inbox.forward.selected
    .replace('{count}', String(picked.size))
    .replace('{max}', max);

  return (
    <Dialog
      title={many ? counted(t.inbox.forward.titleMany, messages.length) : t.inbox.forward.title}
      onClose={onClose}
      layout="center"
      className="sm:max-w-[480px]"
      hint={
        <span aria-live="polite">
          {many && (
            <span className="block">{t.crm.inbox.select.forwardPick.replace('{max}', max)}</span>
          )}
          {counter}
          {full && <span className="block">{t.inbox.forward.max.replace('{max}', max)}</span>}
        </span>
      }
      actions={
        <>
          <Button variant="ghost" onClick={onClose}>
            {t.inbox.forward.close}
          </Button>
          <Button
            disabled={picked.size === 0 || send.isPending}
            aria-busy={send.isPending || undefined}
            onClick={submit}
          >
            {send.isPending ? t.inbox.forward.sending : t.inbox.forward.send}
          </Button>
        </>
      }
    >
      <div className="grid gap-3">
        {send.isError && <FormAlert>{t.inbox.forward.error}</FormAlert>}
        <SearchInput
          aria-label={t.inbox.forward.search}
          placeholder={t.inbox.forward.search}
          value={q}
          onChange={(e) => setQ(e.target.value)}
        />
        {list.isPending ? (
          <p className="text-sm text-ink-3">{t.inbox.forward.loading}</p>
        ) : list.isError ? (
          <FormAlert>{t.common.error}</FormAlert>
        ) : threads.length === 0 ? (
          <p className="text-sm text-ink-3">{t.inbox.forward.empty}</p>
        ) : (
          <ForwardList
            threads={threads}
            picked={picked}
            full={full}
            lockClosed={many}
            onToggle={toggle}
          />
        )}
      </div>
    </Dialog>
  );
}
