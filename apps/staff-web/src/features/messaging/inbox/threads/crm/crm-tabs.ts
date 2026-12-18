import { systemPermissionsOf } from '@ab/catalog';
import { inboxTabsFor, type CrmInboxPreviewRole } from '@ab/shared';
import { t } from '@ab/web-kit';
import { z } from 'zod';
import { crmListTabSchema, type CrmListTab } from './crm.schemas';
import type { CrmViewer } from './crm-inbox.types';

const T = t.crm.inbox.tabs;

export const TAB_WORDS = z.record(crmListTabSchema, z.string()).readonly().decode({
  today: T.all,
  all: T.all,
  unassigned: T.unassigned,
  mine: T.mine,
  students: T.students,
});

interface ListTabs {
  tabs: CrmListTab[];
  teamStrip: boolean;
}

const keysOf = (viewer: CrmViewer, preview: CrmInboxPreviewRole | undefined) =>
  preview ? systemPermissionsOf(preview) : viewer.keys;

/** Sales without inbox.read_all keep today's list as their first and default view. */
const keepsToday = (role: string, keys: readonly string[]): boolean =>
  role === 'sales' && !keys.includes('inbox.read_all');

/** The tabs a role shows (inboxTabsFor); a preview shows the role's own keys and no strip. */
export function listTabs(viewer: CrmViewer, preview: CrmInboxPreviewRole | undefined): ListTabs {
  const role = preview ?? viewer.role;
  const keys = keysOf(viewer, preview);
  const view = inboxTabsFor({ role, keys });
  const today = preview === undefined && keepsToday(role, keys);
  const tabs: CrmListTab[] = today ? ['today', ...view.tabs] : view.tabs;
  return { tabs, teamStrip: view.teamStrip && !preview };
}
