import { TEACHER_CHAT_MODES } from '@ab/settings';
import type { TeacherChatSettings, TeacherChatView } from '@ab/shared';
import { t } from '@ab/web-kit';
import type { TeacherChatDraft } from './TeacherChatForm.types';

/** The saved number is no longer among the enabled ones (turned off or deleted). */
export const isStale = (view: TeacherChatView): boolean =>
  view.number_id !== null && !view.numbers.some((n) => n.id === view.number_id);

/** A stale number starts as the usual one, so a save never resends it unseen. */
export const draftOf = (view: TeacherChatView): TeacherChatDraft => ({
  mode: view.mode,
  numberId: isStale(view) ? '' : (view.number_id ?? ''),
});

export const bodyOf = (draft: TeacherChatDraft): TeacherChatSettings => ({
  mode: draft.mode,
  number_id: draft.numberId || null,
});

export const sameDraft = (a: TeacherChatDraft, b: TeacherChatDraft): boolean =>
  a.mode === b.mode && a.numberId === b.numberId;

export const isChanged = (view: TeacherChatView, draft: TeacherChatDraft): boolean =>
  !sameDraft({ mode: view.mode, numberId: view.number_id ?? '' }, draft);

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
  ...view.numbers.map((n) => ({
    value: n.id,
    label: `${n.label} · ${t.numbers.purpose[n.purpose]}`,
  })),
];
