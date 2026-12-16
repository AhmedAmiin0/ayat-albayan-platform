import type { SettingDef } from '../../defs';
import type { TeacherChatMode } from './teacher-chat.types';

// One switch per teacher page or button, off by default and turned on from the admin portal.
// UI only: the teacher stops seeing and reaching the page on web and mobile; the API, the data
// and the pushes are unchanged. Admin, sales and assistant screens never read these.

const teacherSwitch = (name: string) =>
  ({
    module: 'teacher_pages', group: 'teachers',
    type: 'bool', default: false, public: true,
    labelKey: `settings.${name}`, hintKey: `settings.hints.${name}`,
  }) as const satisfies SettingDef;

/** Old phone bundles still read these two; PUT /admin/teacher-chat writes them with the mode. */
const chatSwitch = (name: string) =>
  ({
    ...teacherSwitch(name), ownedBy: 'teacher_chat', form: false, patch: false,
  }) as const satisfies SettingDef;

/** Teacher page switches; a missing row reads as off (the seeder stores JSON null). */
export const TEACHER_PAGE_SETTINGS = {
  teacher_chats_enabled: chatSwitch('teacherChatsEnabled'),
  teacher_student_messages_enabled: chatSwitch('teacherStudentMessagesEnabled'),
  teacher_earnings_enabled: teacherSwitch('teacherEarningsEnabled'),
  teacher_statements_enabled: teacherSwitch('teacherStatementsEnabled'),
  teacher_feedback_enabled: teacherSwitch('teacherFeedbackEnabled'),
  teacher_internal_meetings_enabled: teacherSwitch('teacherInternalMeetingsEnabled'),
  teacher_scheduled_meetings_enabled: teacherSwitch('teacherScheduledMeetingsEnabled'),
} as const satisfies Record<string, SettingDef>;

/** The teacher page (or meetings button) → the setting that shows it. Web and mobile read this. */
export const TEACHER_PAGE_SWITCH = {
  chats: 'teacher_chats_enabled',
  messages: 'teacher_student_messages_enabled',
  earnings: 'teacher_earnings_enabled',
  statements: 'teacher_statements_enabled',
  feedback: 'teacher_feedback_enabled',
  internalMeetings: 'teacher_internal_meetings_enabled',
  scheduledMeetings: 'teacher_scheduled_meetings_enabled',
} as const satisfies Record<string, keyof typeof TEACHER_PAGE_SETTINGS>;
export type TeacherPage = keyof typeof TEACHER_PAGE_SWITCH;

/** The two switches the chat mode owns (OWNED_VALUE_GROUPS.teacher_chat). */
export const TEACHER_CHAT_SWITCH_KEYS = [
  'teacher_chats_enabled',
  'teacher_student_messages_enabled',
] as const satisfies readonly (keyof typeof TEACHER_PAGE_SETTINGS)[];

/** The five switches the values page edits, in order (value-groups.ts). */
export const TEACHER_VALUE_KEYS = [
  'teacher_earnings_enabled',
  'teacher_statements_enabled',
  'teacher_feedback_enabled',
  'teacher_internal_meetings_enabled',
  'teacher_scheduled_meetings_enabled',
] as const satisfies readonly (keyof typeof TEACHER_PAGE_SETTINGS)[];

/** The seven keys in /admin/settings order (layout.ts). */
export const TEACHER_PAGE_KEYS = [...TEACHER_CHAT_SWITCH_KEYS, ...TEACHER_VALUE_KEYS] as const;

/** A gated teacher route or row → the switches that open it (meetings: either meetings button). */
const TEACHER_GATE_PAGES = {
  chats: ['chats'],
  messages: ['messages'],
  earnings: ['earnings'],
  statements: ['statements'],
  feedback: ['feedback'],
  meetings: ['internalMeetings', 'scheduledMeetings'],
} as const satisfies Record<string, readonly TeacherPage[]>;
export type TeacherGate = keyof typeof TEACHER_GATE_PAGES;

type TeacherSwitches = Readonly<Record<(typeof TEACHER_PAGE_KEYS)[number], boolean>> & {
  readonly teacher_student_chat_mode: TeacherChatMode;
};

/** The chat mode decides the two chat tabs; the old switches stay for old phone bundles. */
const MODE_TAB: Partial<Record<TeacherPage, TeacherChatMode>> = { chats: 'whatsapp', messages: 'app' };

/** Is this teacher page (or meetings button) on in these settings? */
export const teacherPageOn = (config: TeacherSwitches, page: TeacherPage): boolean => {
  const mode = MODE_TAB[page];
  return mode ? config.teacher_student_chat_mode === mode : config[TEACHER_PAGE_SWITCH[page]];
};

/** Does this gated route open: any of its switches on? */
export const teacherGateOpen = (config: TeacherSwitches, gate: TeacherGate): boolean =>
  TEACHER_GATE_PAGES[gate].some((page) => teacherPageOn(config, page));
