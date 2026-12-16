import { apiErrorCode } from '@ab/client-core';
import { t, type FilterPill } from '@ab/mobile-kit';
import { TEACHER_CHAT_MODES, type TeacherChatMode } from '@ab/settings';
import {
  teacherChatErrorSchema,
  type TeacherChatNumber,
  type TeacherChatSettings,
  type TeacherChatView,
} from '@ab/shared';
import type { TeacherChatDraft } from './teacher-chat-form.types';

/** The saved number is no longer offered: turned off or deleted since it was chosen. */
export const numberGone = (view: TeacherChatView): boolean =>
  view.number_id !== null && !view.numbers.some((n) => n.id === view.number_id);

const savedNumber = (view: TeacherChatView): string => view.number_id ?? '';

/** A gone number starts on the usual one, so a Save never resends an id the API refuses. */
export const chatDraft = (view: TeacherChatView): TeacherChatDraft => ({
  mode: view.mode,
  number: numberGone(view) ? '' : savedNumber(view),
});

export const chatBody = (draft: TeacherChatDraft): TeacherChatSettings => ({
  mode: draft.mode,
  number_id: draft.number === '' ? null : draft.number,
});

/** The number counts only for WhatsApp: the app channel sends from none and hides the picker. */
export const chatChanged = (draft: TeacherChatDraft, view: TeacherChatView): boolean =>
  draft.mode !== view.mode || (draft.mode === 'whatsapp' && draft.number !== savedNumber(view));

/** WhatsApp needs the server's thread-ref secret: without it teachers would see family phones. */
export const modeItems = (refReady: boolean): FilterPill<TeacherChatMode>[] =>
  TEACHER_CHAT_MODES.map((mode) => ({
    value: mode,
    label: t.teacherChatAdmin.modes[mode],
    disabled: mode === 'whatsapp' && !refReady,
  }));

export const numberItems = (numbers: readonly TeacherChatNumber[]): FilterPill<string>[] => [
  { value: '', label: t.teacherChatAdmin.usualNumber },
  ...numbers.map((n) => ({ value: n.id, label: `${n.label} · ${t.numbers.purpose[n.purpose]}` })),
];

/** PUT /admin/teacher-chat's 409 reasons in words; anything else is the generic failure. */
export function teacherChatErrorText(error: unknown): string {
  const code = teacherChatErrorSchema.safeParse(apiErrorCode(error));
  const errors = t.teacherChatAdmin.errors;
  return code.success ? errors[code.data] : errors.generic;
}

/** Without settings.write every choice shows but none can be picked. */
export const lockedFor = <V extends string>(items: FilterPill<V>[], canWrite: boolean) =>
  items.map((item) => ({ ...item, disabled: item.disabled === true || !canWrite }));
