import { FORWARD_MAX_TARGETS } from '@ab/shared';
import type { ReactNode } from 'react';
import { Button, Dialog, FormAlert, SearchInput, t } from '@ab/web-kit';
import { ForwardList } from '@/features/messaging/inbox/messages/forward/ForwardList';
import type { ForwardListState } from '@/features/messaging/inbox/messages/forward/forward-list-state';
import type { ForwardDialogProps } from './ForwardDialog.types';
import { useForwardDialog } from './use-forward-dialog';

const max = String(FORWARD_MAX_TARGETS);

/** An out-of-window chat can be picked and the server skips it; retries reuse the id (rule 8). */
export function ForwardDialog(props: ForwardDialogProps) {
  const { q, setQ, picked, full, threads, state, counter, toggle, submit, send } =
    useForwardDialog(props);
  const body: Record<ForwardListState, ReactNode> = {
    loading: <p className="text-sm text-ink-3">{t.inbox.forward.loading}</p>,
    error: <FormAlert>{t.common.error}</FormAlert>,
    empty: <p className="text-sm text-ink-3">{t.inbox.forward.empty}</p>,
    list: <ForwardList threads={threads} picked={picked} full={full} onToggle={toggle} />,
  };
  return (
    <Dialog
      title={t.inbox.forward.title}
      onClose={props.onClose}
      layout="center"
      className="sm:max-w-[480px]"
      hint={
        <span aria-live="polite">
          {counter}
          {full && <span className="block">{t.inbox.forward.max.replace('{max}', max)}</span>}
        </span>
      }
      actions={
        <>
          <Button variant="ghost" onClick={props.onClose}>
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
        {body[state]}
      </div>
    </Dialog>
  );
}
