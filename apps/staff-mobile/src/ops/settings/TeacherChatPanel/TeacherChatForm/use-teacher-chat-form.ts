import { pathKey } from '@ab/client-core';
import { t, useHolds } from '@ab/mobile-kit';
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
      client.setQueryData(teacherChatQuery.queryKey, answer);
      // The mode also sets the teacher page switches that the settings reads carry.
      void client.invalidateQueries({ queryKey: pathKey('/settings') });
      setEdit(null);
      setSaved(true);
    },
  });
  const draft = edit ?? chatDraft(view);
  const change = (next: Partial<TeacherChatDraft>) => {
    setSaved(false);
    setEdit({ ...draft, ...next });
  };
  return {
    draft,
    modes: lockedFor(modeItems(view.ref_ready), canWrite),
    numbers: lockedFor(numberItems(view.numbers), canWrite),
    picksNumber: draft.mode === 'whatsapp',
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
