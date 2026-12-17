import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useId } from 'react';
import { t } from '@ab/web-kit';
import { CONFIG_QUERY_KEYS } from '@/lib/settings/query-keys';
import {
  saveTeacherChat,
  teacherChatQuery,
} from '@/features/platform/settings/pages/communications/tabs/TeacherChatTab/teacher-chat-api';
import { teacherChatErrorText } from '@/features/platform/settings/pages/communications/tabs/TeacherChatTab/teacher-chat-error';
import {
  bodyOf,
  draftOf,
  isChanged,
  isStale,
  modeOptions,
  numberOptions,
  sameDraft,
} from './teacher-chat-form';
import type { TeacherChatDraft, TeacherChatFormProps } from './TeacherChatForm.types';

/** The mode decides the teachers' tabs, so public settings and the values page re-read it. */
const REREAD = [
  CONFIG_QUERY_KEYS.publicConfig,
  CONFIG_QUERY_KEYS.settings,
  CONFIG_QUERY_KEYS.entries,
];

export function useTeacherChatForm({ view, canWrite, onNote, held, onHold }: TeacherChatFormProps) {
  const client = useQueryClient();
  const start = draftOf(view);
  const draft = held ?? start;
  const save = useMutation({
    mutationFn: () => saveTeacherChat(bodyOf(draft)),
    onSuccess: (saved) => {
      client.setQueryData(teacherChatQuery.queryKey, saved);
      REREAD.forEach((queryKey) => void client.invalidateQueries({ queryKey }));
      onHold(null);
      onNote(t.teacherChatAdmin.saved);
    },
  });
  // Back at the starting choice there is nothing to keep, so the leave guard stays quiet.
  const change = (patch: Partial<TeacherChatDraft>) => {
    const next = { ...draft, ...patch };
    onHold(sameDraft(next, start) ? null : next);
  };
  return {
    draft,
    hintId: useId(),
    modes: modeOptions(view),
    numbers: numberOptions(view),
    picksNumber: draft.mode === 'whatsapp',
    stale: isStale(view),
    error: save.isError ? teacherChatErrorText(save.error) : undefined,
    canSave: canWrite && isChanged(view, draft) && !save.isPending,
    saving: save.isPending,
    onMode: (mode: TeacherChatDraft['mode']) => change({ mode }),
    onNumber: (numberId: string) => change({ numberId }),
    onSubmit: (e: { preventDefault: () => void }) => {
      e.preventDefault();
      save.mutate();
    },
  };
}
