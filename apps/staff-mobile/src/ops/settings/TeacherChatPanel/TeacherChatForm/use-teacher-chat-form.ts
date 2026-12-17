import { pathKey } from '@ab/client-core';
import { t, useHolds } from '@ab/mobile-kit';
import { configEntriesRoutes } from '@ab/settings';
import type { TeacherChatView } from '@ab/shared';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { teacherChat, teacherChatQuery } from '@/ops/settings/TeacherChatPanel/teacher-chat-calls';
import {
  chatBody,
  chatChanged,
  chatDraft,
  lockedFor,
  modeItems,
  numberGone,
  numberItems,
  teacherChatErrorText,
} from '@/ops/settings/TeacherChatPanel/teacher-chat-form';
import type { TeacherChatDraft } from '@/ops/settings/TeacherChatPanel/teacher-chat-form.types';
import type { TeacherChatFormProps, TeacherChatFormState } from './TeacherChatForm.types';

/** A draft over the saved view until PUT /admin/teacher-chat answers with the new one. */
export function useTeacherChatForm({ view }: TeacherChatFormProps): TeacherChatFormState {
  const client = useQueryClient();
  const canWrite = useHolds('settings.write');
  const [edit, setEdit] = useState<TeacherChatDraft | null>(null);
  const [saved, setSaved] = useState(false);
  const save = useMutation({
    mutationFn: teacherChat.save,
    onSuccess: (answer: TeacherChatView) => {
      client.setQueryData<TeacherChatView>(teacherChatQuery.queryKey, answer);
      // The mode also sets the teacher page switches that the settings and values reads carry.
      void client.invalidateQueries({ queryKey: pathKey('/settings') });
      void client.invalidateQueries({ queryKey: [...configEntriesRoutes.list.key.all] });
      setEdit(null);
      setSaved(true);
    },
  });
  const draft = edit ?? chatDraft(view);
  const picksNumber = draft.mode === 'whatsapp';
  const change = (next: Partial<TeacherChatDraft>) => {
    setSaved(false);
    setEdit({ ...draft, ...next });
  };
  return {
    draft,
    modes: lockedFor(modeItems(view.ref_ready), canWrite),
    numbers: lockedFor(numberItems(view.numbers), canWrite),
    picksNumber,
    staleNote: picksNumber && numberGone(view) ? t.teacherChatAdmin.staleNumber : undefined,
    refNote: view.ref_ready ? undefined : t.teacherChatAdmin.refNotReady,
    canWrite,
    dirty: chatChanged(draft, view),
    saving: save.isPending,
    error: save.isError ? teacherChatErrorText(save.error) : undefined,
    saved,
    onMode: (mode) => change({ mode }),
    onNumber: (number) => change({ number }),
    onSave: () => save.mutate(chatBody(draft)),
  };
}
