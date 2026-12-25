import type { IntegrationGroup } from '@ab/catalog';
import { z } from 'zod';
import { t, type TabOption } from '@ab/web-kit';
import {
  INTEGRATIONS_TABS,
  integrationsTabSchema,
  type IntegrationsTab,
} from './integrations-tab.schemas';

export const INTEGRATIONS_TABS_ID = 'integrations';

const groupsSchema = z.custom<readonly IntegrationGroup[]>();

/** Together they are INTEGRATIONS_PAGE_GROUPS, in its order (tests hold it). */
export const TAB_GROUPS = z
  .record(integrationsTabSchema, groupsSchema)
  .readonly()
  .decode({
    live: ['calls', 'livekit', 'livekit_cloud', 'agora'],
    notifications: ['expo', 'web_push'],
    fx: ['fx'],
    google: ['google'],
    media: ['giphy'],
    storage: ['storage'],
    payment: ['stripe'],
  });

export const integrationsTabs = (): TabOption<IntegrationsTab>[] =>
  INTEGRATIONS_TABS.map((value) => ({ value, label: t.integrations.tabs[value] }));

export const integrationsTabOf = (group: IntegrationGroup): IntegrationsTab =>
  INTEGRATIONS_TABS.find((tab) => TAB_GROUPS[tab].includes(group)) ?? 'live';

/** The route's search for a tab: the default tab leaves `?tab=` out. */
export const integrationsTabSearchOf = (tab: IntegrationsTab) => ({
  tab: tab === 'live' ? undefined : tab,
});
