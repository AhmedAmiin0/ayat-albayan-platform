// The domain registry files' helpers. The *_SETTINGS constants stay internal: registry.ts spreads
// them into SETTINGS_REGISTRY, the one public view of every entry.
export { academyWhatsappUrl } from './academy';
export {
  CRM_SECTION_KEY,
  CRM_SECTIONS,
  CRM_SETTING_KEYS,
  crmSectionOn,
  crmSectionSchema,
  crmSettingKeySchema,
  isCrmSettingKey,
  type CrmSection,
  type CrmSettingKey,
  type CrmSwitches,
} from './crm';
export {
  HR_LEAVE_APPROVALS,
  HR_PART_MASTERED,
  HR_PART_NEEDS,
  HR_PARTS,
  HR_SWITCH_KEY,
  HR_SWITCH_KEYS,
  HR_SWITCHES,
  HR_VALUE_KEYS,
  hrLeaveApprovalSchema,
  hrAnyPartOn,
  hrPartBuilt,
  hrPartOn,
  hrPartSchema,
  hrSwitchSchema,
  type HrLeaveApproval,
  type HrPart,
  type HrSwitch,
  type HrSwitches,
  type HrSwitchKey,
  type HrValueKey,
} from './hr';
export { FEEDBACK_MODES, type FeedbackMode } from './feedback';
export { COMMS_SOURCES, type CommsSource } from './messaging';
export { uploadMaxBytes } from './uploads';
export { CLASSROOM_SERVER_MODES, classroomServerModeSchema } from './teaching/classroom';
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
