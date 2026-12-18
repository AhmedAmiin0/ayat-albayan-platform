import { systemPermissionsOf, type UserRole } from '@ab/catalog';
import { inboxTabsFor, type CrmInboxPreviewRole, type CrmInboxTeam } from '@ab/shared';
import { z } from 'zod';
import type { CrmInboxListFilter } from '../crm-inbox-api.types';
import { snoozePresetSchema, type CrmListTab, type SnoozePreset } from './crm-inbox-view.schemas';
import type { CrmListParts, CrmListTabs, CrmListViewer } from './crm-inbox-view.types';

export const CRM_LIST_PAGE = 50;
const HOUR = 3_600_000;
const MINUTE = 60_000;

const SNOOZE_MS = z
  .record(snoozePresetSchema, z.number())
  .readonly()
  .decode({ hour: HOUR, threeHours: 3 * HOUR, day: 24 * HOUR, week: 7 * 24 * HOUR });

/**
 * The tabs a role shows (inboxTabsFor). Sales without inbox.read_all keep today's list as their
 * first and default view; a preview shows the role's own system keys and never the team strip.
 */
export function crmListTabs({ role, keys, preview }: CrmListViewer): CrmListTabs {
  return preview ? previewTabs(preview) : ownTabs(role, keys);
}

function previewTabs(as: CrmInboxPreviewRole): CrmListTabs {
  return { tabs: inboxTabsFor({ role: as, keys: systemPermissionsOf(as) }).tabs, teamStrip: false };
}

const keepsToday = (role: UserRole, keys: readonly string[]): boolean =>
  role === 'sales' && !keys.includes('inbox.read_all');

function ownTabs(role: UserRole, keys: readonly string[]): CrmListTabs {
  const view = inboxTabsFor({ role, keys });
  const tabs: CrmListTab[] = keepsToday(role, keys) ? ['today', ...view.tabs] : view.tabs;
  return { tabs, teamStrip: view.teamStrip };
}

/** The list query: only the filters in use, so each view keeps one cache key. */
export const crmListFilter = (parts: CrmListParts): CrmInboxListFilter => {
  const { tab, channel, assignee, as } = parts;
  return {
    tab,
    limit: CRM_LIST_PAGE,
    ...(channel === 'all' ? {} : { channel }),
    ...(assignee === undefined ? {} : { assignee }),
    ...(as === undefined ? {} : { as }),
  };
};

/** A snooze's end counted from the server's «now» (a page's or the state's server_now). */
export const snoozeEnd = (serverNow: string, preset: SnoozePreset): string =>
  new Date(Date.parse(serverNow) + SNOOZE_MS[preset]).toISOString();

/** Whole minutes the oldest unanswered message has waited, by the server's clock. */
type Waited = Pick<CrmInboxTeam, 'oldest_unanswered_at' | 'server_now'>;

export function oldestMinutes(team: Waited): number | null {
  if (team.oldest_unanswered_at === null) return null;
  const waited = Date.parse(team.server_now) - Date.parse(team.oldest_unanswered_at);
  return Math.max(0, Math.floor(waited / MINUTE));
}
