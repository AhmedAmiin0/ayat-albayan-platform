// The domain registry files' helpers. The *_SETTINGS constants stay internal: registry.ts spreads
// them into SETTINGS_REGISTRY, the one public view of every entry.
export { academyWhatsappUrl } from './academy';
export {
  CRM_ANSWER_MODES,
  CRM_ANSWER_PROVIDERS,
  CRM_ANSWER_SETTING_KEYS,
  CRM_ANSWER_TONE_MAX,
  CRM_ANSWER_MODEL_MAX,
  CRM_ANSWER_WHEN,
  crmAnswerModeSchema,
  crmAnswerProviderSchema,
  crmAnswerWhenSchema,
  CRM_SECTION_KEY,
  CRM_SECTIONS,
  CRM_SETTING_KEYS,
  crmSectionOn,
  crmSectionSchema,
  crmSettingKeySchema,
  isCrmSettingKey,
  type CrmSection,
  type CrmAnswerProvider,
  type CrmAnswerSettingKey,
  type CrmSettingKey,
  type CrmSwitches,
} from './crm';
export { FEEDBACK_MODES, type FeedbackMode } from './feedback';
export { COMMS_SOURCES, type CommsSource } from './messaging';
export { uploadMaxBytes } from './uploads';
export {
  TEACHER_CHAT_MODES,
  teacherChatModeSchema,
  teacherChatSwitches,
} from './teaching/teacher-chat';
export type { TeacherChatMode } from './teaching/teacher-chat';
export {
  TEACHER_PAGE_SWITCH,
  teacherGateOpen,
  teacherPageOn,
  type TeacherGate,
  type TeacherPage,
} from './teaching/teacher-pages';
