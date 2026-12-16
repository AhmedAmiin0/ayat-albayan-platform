import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useId, useState } from 'react';
import { t } from '@ab/web-kit';
import { teacherChatKeys } from '@/features/platform/keys';
import { CONFIG_QUERY_KEYS } from '@/lib/settings/query-keys';
import { saveTeacherChat } from '@/features/platform/settings/pages/communications/tabs/TeacherChatTab/teacher-chat-api';
import { teacherChatErrorText } from '@/features/platform/settings/pages/communications/tabs/TeacherChatTab/teacher-chat-error';
import { bodyOf, draftOf, isChanged, modeOptions, numberOptions } from './teacher-chat-form';
import type { TeacherChatDraft, TeacherChatFormProps } from './TeacherChatForm.types';

/** The mode decides the teachers' tabs, so public settings and the values page re-read it. */
const REREAD = [
  CONFIG_QUERY_KEYS.publicConfig,
  CONFIG_QUERY_KEYS.settings,
  CONFIG_QUERY_KEYS.entries,
];

export function useTeacherChatForm({ view, canWrite, onNote }: TeacherChatFormProps) {
  const client = useQueryClient();
  const [draft, setDraft] = useState<TeacherChatDraft>(draftOf(view));
  const save = useMutation({
    mutationFn: () => saveTeacherChat(bodyOf(draft)),
    onSuccess: (saved) => {
      client.setQueryData(teacherChatKeys.view(), saved);
      REREAD.forEach((queryKey) => void client.invalidateQueries({ queryKey }));
      onNote(t.teacherChatAdmin.saved);
    },
  });
  return {
    draft,
    hintId: useId(),
    modes: modeOptions(view),
    numbers: numberOptions(view),
    error: save.isError ? teacherChatErrorText(save.error) : undefined,
    canSave: canWrite && isChanged(view, draft) && !save.isPending,
    saving: save.isPending,
    onMode: (mode: TeacherChatDraft['mode']) => setDraft((d) => ({ ...d, mode })),
    onNumber: (numberId: string) => setDraft((d) => ({ ...d, numberId })),
    onSubmit: (e: { preventDefault: () => void }) => {
      e.preventDefault();
      save.mutate();
    },
  };
}
