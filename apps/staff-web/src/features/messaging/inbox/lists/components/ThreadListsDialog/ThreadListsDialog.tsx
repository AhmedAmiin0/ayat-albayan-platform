import type { ChatListRef } from '@ab/shared';
import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { Button, Dialog, FormAlert, Icon, t } from '@ab/web-kit';
import { chatListsQuery } from '@/features/messaging/inbox/lists/lib/api';
import { CreateListDialog } from '@/features/messaging/inbox/lists/components/CreateListDialog';
import { useMembership } from '@/features/messaging/inbox/lists/lib/use-membership';
import { ListsBody } from './ListsBody';

const L = t.inbox.lists;

export interface ThreadListsDialogProps {
  phone: string;
  /** The lists the chat is in now (ThreadDetail.lists). */
  lists: readonly ChatListRef[];
  onClose: () => void;
}

/** Saved on each toggle; creating a list also adds the chat to it in one go (docs/22 §4). */
export function ThreadListsDialog({ phone, lists, onClose }: ThreadListsDialogProps) {
  const all = useQuery(chatListsQuery);
  const { member, toggle, failed } = useMembership(phone, lists);
  const [creating, setCreating] = useState(false);
  if (creating) {
    return (
      <CreateListDialog
        onClose={() => setCreating(false)}
        onCreated={(list) => {
          toggle(list.id, true);
          setCreating(false);
        }}
      />
    );
  }
  const close = (
    <Button type="button" variant="ghost" onClick={onClose}>
      {t.common.close}
    </Button>
  );
  return (
    <Dialog layout="center" title={L.title} onClose={onClose} actions={close}>
      <div className="grid gap-3">
        <ListsBody lists={all} member={member} onToggle={toggle} />
        {failed && <FormAlert>{L.saveError}</FormAlert>}
        <Button
          type="button"
          variant="secondary"
          className="justify-self-start"
          onClick={() => setCreating(true)}
        >
          <Icon name="plus" />
          {L.new}
        </Button>
      </div>
    </Dialog>
  );
}
