import { TEACHER_CHAT_MODES } from '@ab/settings';
import type { TeacherChatSettings, TeacherChatView } from '@ab/shared';
import { t } from '@ab/web-kit';
import type { TeacherChatDraft } from './TeacherChatForm.types';

export const draftOf = (view: TeacherChatView): TeacherChatDraft => ({
  mode: view.mode,
  numberId: view.number_id ?? '',
});

export const bodyOf = (draft: TeacherChatDraft): TeacherChatSettings => ({
  mode: draft.mode,
  number_id: draft.numberId || null,
});

export function isChanged(view: TeacherChatView, draft: TeacherChatDraft): boolean {
  const saved = draftOf(view);
  return saved.mode !== draft.mode || saved.numberId !== draft.numberId;
}

/** WhatsApp needs the server's ref secret: without it the choice is offered but disabled. */
export const modeOptions = (view: TeacherChatView) =>
  TEACHER_CHAT_MODES.map((value) => ({
    value,
    label: t.teacherChatAdmin.modes[value],
    disabled: value === 'whatsapp' && !view.ref_ready,
  }));

/** '' first: the usual number, sent as number_id null. */
export const numberOptions = (view: TeacherChatView) => [
  { value: '', label: t.teacherChatAdmin.usualNumber },
  ...view.numbers.map((n) => ({ value: n.id, label: n.label })),
];
