import { crmInboxTeamQuery, invalidateKeys } from '@ab/client-core';
import type { CrmInboxNoteAdd, CrmInboxPerson } from '@ab/shared';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { t } from '@ab/mobile-kit';
import { crmCalls, crmWrites } from '@/inbox/leads/crm/crm-api';
import { useCrmViewer } from '@/inbox/leads/crm/use-crm-viewer';
import type { NoteComposerProps } from './NoteComposer.types';
import { mentionsIn, withMention } from './note-composer.helpers';

const N = t.crm.inbox.notes;
const NOBODY: readonly CrmInboxPerson[] = [];

/** The colleagues to mention come from the team (inbox.assign); read once the sheet opens. */
function useMentions(setText: (next: (now: string) => string) => void) {
  const viewer = useCrmViewer();
  const [open, setOpen] = useState(false);
  const [picked, setPicked] = useState<CrmInboxPerson[]>([]);
  const allowed = viewer.can('inbox.assign');
  const team = useQuery({ ...crmInboxTeamQuery(crmCalls), enabled: allowed && open });
  const onPick = (person: CrmInboxPerson) => {
    setOpen(false);
    setPicked((now) => [...now, person]);
    setText((now) => withMention(now, person));
  };
  return {
    picked,
    reset: () => setPicked([]),
    show: allowed ? () => setOpen(true) : null,
    sheet: { open, people: team.data?.people ?? NOBODY, onPick, onClose: () => setOpen(false) },
  };
}

/** The note's text, the colleagues it mentions and its save (one bell per mention, no push). */
export function useNoteComposer({ id }: NoteComposerProps) {
  const client = useQueryClient();
  const [text, setText] = useState('');
  const mentions = useMentions(setText);
  const save = useMutation({
    mutationFn: (body: CrmInboxNoteAdd) => crmWrites.addNote.mutationFn({ id, ...body }),
    onSuccess: (_note, body) => {
      setText('');
      mentions.reset();
      return invalidateKeys(client, crmWrites.addNote.staleKeys({ id, ...body }));
    },
  });
  const body = text.trim();
  return {
    text: { value: text, onChangeText: setText, label: N.placeholder },
    send: {
      disabled: body === '' || save.isPending,
      onSend: () => save.mutate({ body, mentions: mentionsIn(text, mentions.picked) }),
    },
    error: save.isError ? t.crm.inbox.screen.writeFailed : null,
    mention: mentions.show,
    sheet: mentions.sheet,
  };
}
