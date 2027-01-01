import {
  isEditableValueKey,
  OWNED_VALUE_GROUPS,
  SETTING_KEYS,
  VALUE_GROUP_IDS,
  valueGroupKeys,
  type OwnedValueGroupId,
  type SettingKey,
} from '@ab/settings';
import { matchesSetting, matchesText } from '@/components/settings/search/settings-search';
import { settingText } from '@/components/settings/search/setting-text';
import {
  groupLabel,
  type ValuesGroupId,
} from '@/features/platform/settings/values/lib/value-groups-view';
import { groupsMatch, INTEGRATIONS_PAGE_GROUPS, LEGACY_LINE_GROUPS, SAFETY_GROUPS } from '@/features/platform/integrations/integration-places';
import { linesMatch } from '@/features/messaging/messaging/lines/lines-match';
import { catalogueMatch } from '@/features/messaging/notification-catalogue/catalogue-match';
import { numbersMatch } from '@/features/messaging/numbers/numbers-section';
import { appearanceMatch } from '@/features/platform/settings/sections/AppearanceSection';
import { templatesMatch } from '@/features/messaging/templates/templates-match';
import { t } from '@ab/web-kit';
import { HUB_PATHS } from './hub-paths';

// The hub search (docs/26b §1, states.html#hub): every setting by label, description or key, and
// the module pages by their own words. Each hit links to the view or tab that holds it.

/** One search result: what matched, where it lives, and the link there. */
export interface HubHit {
  id: string;
  label: string;
  where: string;
  href: string;
  /** The setting's row key (shown small, LTR), for settings only. */
  settingKey?: SettingKey;
}

const GROUP_OF = new Map<SettingKey, ValuesGroupId>();
for (const group of VALUE_GROUP_IDS) {
  for (const k of valueGroupKeys(group)) GROUP_OF.set(k, group);
}
for (const [group, keys] of Object.entries(OWNED_VALUE_GROUPS)) {
  for (const k of keys) GROUP_OF.set(k, group as OwnedValueGroupId);
}

const H = t.settingsHub;
const VALUES = t.settingsValues.title;
const COMMS = t.settingsPages.communications;
/** The page's own word for a group stands in where the hub has none. */
const HUB_WORDS: Partial<Record<ValuesGroupId, string>> = H.groups;

/** Owned groups with a page of their own: their keys open that page (docs/77 §5). */
const CRM_HIT = { where: t.crmSections.title, href: HUB_PATHS.crm };
const OWN_PAGE: Partial<Record<string, { where: string; href: string }>> = {
  crm: CRM_HIT,
  crm_connections: CRM_HIT,
};

/** An editable key opens its group with the search; every other key opens its group. */
function settingHit(key: SettingKey, query: string): HubHit {
  const group = GROUP_OF.get(key);
  const base = { id: `setting:${key}`, label: settingText(key).label, settingKey: key };
  const page = group ? OWN_PAGE[group] : undefined;
  if (page) return { ...base, ...page };
  if (!group) return { ...base, where: VALUES, href: HUB_PATHS.values };
  const where = `${VALUES} › ${HUB_WORDS[group] ?? groupLabel(group)}`;
  const params = new URLSearchParams({ group });
  if (isEditableValueKey(key)) params.set('q', query.trim());
  return { ...base, where, href: `${HUB_PATHS.values}?${params.toString()}` };
}

interface ModuleEntry {
  id: string;
  label: string;
  where: string;
  href: string;
  matches: (query: string) => boolean;
}

const linesOrLegacyMatch = (query: string): boolean =>
  linesMatch(query) || groupsMatch(LEGACY_LINE_GROUPS)(query);

const savedRepliesMatch = (query: string): boolean => matchesText(`${t.savedReplies.title} ${t.savedReplies.manageIntro}`, query);

const googleMatch = (query: string): boolean => matchesText(`${H.googleName} ${t.googleSync.title} ${t.googleSync.intro}`, query);

const HR = t.hr;
const HR_WORDS = [...Object.values(HR.parts), ...Object.values(HR.settings)]
  .map(({ name, desc }) => `${name} ${desc}`)
  .join(' ');

/** The module pages the search reaches, in hub order. */
const MODULES: readonly ModuleEntry[] = [
  { id: 'lines', label: t.templates.settings.lines.title, where: COMMS, href: `${HUB_PATHS.communications}?tab=numbers`, matches: linesOrLegacyMatch },
  { id: 'numbers', label: t.numbers.title, where: COMMS, href: `${HUB_PATHS.communications}?tab=numbers`, matches: numbersMatch },
  { id: 'catalogue', label: t.notificationRules.title, where: COMMS, href: `${HUB_PATHS.communications}?tab=catalogue`, matches: catalogueMatch },
  { id: 'templates', label: t.templates.title, where: COMMS, href: `${HUB_PATHS.communications}?tab=templates`, matches: templatesMatch },
  { id: 'savedReplies', label: t.savedReplies.title, where: COMMS, href: `${HUB_PATHS.communications}?tab=savedReplies`, matches: savedRepliesMatch },
  { id: 'safety', label: t.settingsPages.communicationsTabs.safety, where: COMMS, href: `${HUB_PATHS.communications}?tab=safety`, matches: groupsMatch(SAFETY_GROUPS) },
  { id: 'hr', label: HR.parts.module.name, where: HR.parts.module.name, href: HUB_PATHS.hr, matches: (query) => matchesText(HR_WORDS, query) },
  { id: 'integrations', label: t.integrations.title, where: t.integrations.title, href: HUB_PATHS.integrations, matches: groupsMatch(INTEGRATIONS_PAGE_GROUPS) },
  { id: 'google', label: t.googleSync.title, where: H.googleName, href: HUB_PATHS.google, matches: googleMatch },
  { id: 'appearance', label: t.settings.theme, where: t.settings.sections.appearance, href: HUB_PATHS.appearance, matches: appearanceMatch },
];

/** Every hit: settings that have a group (registry order), then pages; none for an empty search. */
export function searchHub(query: string): HubHit[] {
  if (query.trim() === '') return [];
  const grouped = SETTING_KEYS.filter((k) => GROUP_OF.has(k));
  const settings = grouped
    .filter((k) => matchesSetting(k, query))
    .map((k) => settingHit(k, query));
  const modules = MODULES.filter((m) => m.matches(query)).map((m) => ({
    id: `page:${m.id}`,
    label: m.label,
    where: m.where,
    href: m.href,
  }));
  return [...settings, ...modules];
}
