import { crmInboxTeamQuery } from '@ab/client-core';
import type { CrmInboxPerson } from '@ab/shared';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useId, useRef, useState, type SubmitEvent } from 'react';
import { t } from '@ab/web-kit';
import {
  crmCalls,
  crmWrites,
  invalidateAll,
} from '@/features/messaging/inbox/threads/crm/crm-inbox-api';
import { useCrmViewer } from '@/features/messaging/inbox/threads/crm/use-crm-viewer';
import type { NoteComposerProps } from './NoteComposer.types';
import { mentionsIn } from './note-composer.helpers';

const N = t.crm.inbox.notes;

/** The note's text and the colleagues it mentions; saving clears both. */
export function useNoteComposer({ id }: NoteComposerProps) {
  const client = useQueryClient();
  const viewer = useCrmViewer();
  const fieldRef = useRef<HTMLTextAreaElement>(null);
  const [text, setText] = useState('');
  const [picked, setPicked] = useState<CrmInboxPerson[]>([]);
  const team = useQuery({ ...crmInboxTeamQuery(crmCalls), enabled: viewer.can('inbox.assign') });
  const save = useMutation({
    mutationFn: crmWrites.addNote.mutationFn,
    onSuccess: () => {
      setText('');
      setPicked([]);
    },
    onSettled: (_note, _error, input) => invalidateAll(client, crmWrites.addNote.staleKeys(input)),
  });
  const body = text.trim();
  const submit = (e: SubmitEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (body !== '') save.mutate({ id, body, mentions: mentionsIn(body, picked) });
  };
  return {
    formId: useId(),
    fieldRef,
    field: {
      label: N.label,
      placeholder: N.placeholder,
      value: text,
      onChange: (e: { target: { value: string } }) => setText(e.target.value),
    },
    onText: setText,
    send: { disabled: body === '' || save.isPending, busy: save.isPending, label: N.save },
    invalid: save.isError,
    error: save.isError ? t.crm.inbox.screen.writeFailed : null,
    people: team.data?.people ?? [],
    mention: (person: CrmInboxPerson) => {
      setText(`${text}@${person.name} `);
      setPicked([...picked, person]);
    },
    submit,
  };
}
