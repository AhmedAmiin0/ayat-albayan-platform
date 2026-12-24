import {
  OWNED_VALUE_GROUPS,
  VALUE_GROUP_IDS,
  VALUE_GROUPS,
  type OwnedValueGroupId,
  type SettingKey,
  type ValueGroupId,
} from '@ab/settings';
import { t } from '@ab/web-kit';

// Group list (docs/26b §2); "All" is not a group, only the result of a search or filter.

export type ValuesGroupId = ValueGroupId | 'custom' | OwnedValueGroupId;

export const OWNED_GROUP_IDS: readonly OwnedValueGroupId[] = ['notifications', 'sending', 'teacher_chat', 'google'];

/** Every group in list order. */
export const GROUP_IDS: readonly ValuesGroupId[] = [...VALUE_GROUP_IDS, 'custom', ...OWNED_GROUP_IDS];

export const isOwnedGroup = (id: ValuesGroupId): id is OwnedValueGroupId =>
  (OWNED_GROUP_IDS as readonly string[]).includes(id);

/** `?group=` → a known group; a missing or unknown one opens the first group. */
export function resolveGroup(raw: string | undefined): ValuesGroupId {
  const hit = GROUP_IDS.find((id) => id === raw);
  return hit ?? GROUP_IDS[0] ?? 'schedule';
}

const SECTION_LABEL: Partial<Record<ValuesGroupId, string>> = {
  schedule: t.settings.sections.schedule,
  classroom: t.settings.sections.classroom,
  reports: t.settings.sections.reports,
  accounts: t.settings.sections.accounts,
  uploads: t.settings.sections.uploads,
  academy: t.settings.sections.academy,
  sales: t.settings.sections.sales,
  custom: t.config.sections.custom,
};

const g = t.settingsValues.groups;
const NEW_LABEL: Partial<Record<ValuesGroupId, string>> = {
  room_tools: g.roomTools,
  payouts: g.payouts,
  messages: g.messages,
  retention: g.retention,
  teachers: g.teachers,
  notifications: g.notifications,
  sending: g.sending,
  teacher_chat: g.teacherChat,
  google: g.google,
  family: g.family,
  system: g.system,
  attend: g.attend,
};

/** The group's name (today's section words where they exist). */
export const groupLabel = (id: ValuesGroupId): string => SECTION_LABEL[id] ?? NEW_LABEL[id] ?? id;

const isOwnedRows = (id: ValuesGroupId): id is keyof typeof OWNED_VALUE_GROUPS =>
  Object.hasOwn(OWNED_VALUE_GROUPS, id);

/** None for custom values and Google, which are not settings rows. */
export function groupKeys(id: ValuesGroupId): readonly SettingKey[] {
  if (id === 'custom' || id === 'google') return [];
  if (isOwnedRows(id)) return OWNED_VALUE_GROUPS[id];
  return VALUE_GROUPS[id];
}

const CRM_PAGE = { to: '/admin/settings/crm-sections', label: t.crmSections.title };

/** Where a module-owned group is edited (the page, and its tab when it has one), and the link's words. */
export const OWNER_PAGE: Record<
  OwnedValueGroupId,
  { to: string; search?: Record<string, string>; label: string }
> = {
  notifications: {
    to: '/admin/settings/communications',
    search: { tab: 'catalogue' },
    label: t.settingsValues.editFrom.communications,
  },
  sending: { to: '/admin/settings/communications', label: t.settingsValues.editFrom.communications },
  teacher_chat: {
    to: '/admin/settings/communications',
    search: { tab: 'teacher-chat' },
    label: t.settingsValues.editFrom.communications,
  },
  google: { to: '/admin/settings/google', label: t.settingsValues.editFrom.google },
  crm: CRM_PAGE,
  crm_connections: CRM_PAGE,
  gender_rule: {
    to: '/admin/settings/values',
    search: { group: 'schedule' },
    label: t.genderRule.name,
  },
};

export function groupOfKey(key: SettingKey): ValuesGroupId | undefined {
  return GROUP_IDS.find((id) => groupKeys(id).includes(key));
}
