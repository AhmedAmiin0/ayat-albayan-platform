import { permissionSchema, userRoleSchema } from '@ab/catalog';
import { z } from 'zod';
import { inboxTabSchema } from './inbox-tabs.schemas';
import type { InboxTabsInput, InboxTabsView } from './inbox-tabs.types';

// A tab shows when its key is null or held. Sales keep today's list without inbox.read_all, so
// their «all» tab needs it; «unassigned» needs inbox.claim. A teacher only reads their families.
const tabRule = z.object({ tab: inboxTabSchema, needs: permissionSchema.nullable() });

const TABS_BY_ROLE = z
  .record(userRoleSchema, z.object({ tabs: z.array(tabRule).readonly(), teamStrip: z.boolean() }))
  .readonly()
  .decode({
    admin: {
      tabs: [
        { tab: 'all', needs: null },
        { tab: 'unassigned', needs: null },
        { tab: 'mine', needs: null },
      ],
      teamStrip: true,
    },
    sales: {
      tabs: [
        { tab: 'mine', needs: null },
        { tab: 'unassigned', needs: 'inbox.claim' },
        { tab: 'all', needs: 'inbox.read_all' },
      ],
      teamStrip: false,
    },
    teacher: { tabs: [{ tab: 'students', needs: null }], teamStrip: false },
    assistant: { tabs: [], teamStrip: false },
    guardian: { tabs: [], teamStrip: false },
    student: { tabs: [], teamStrip: false },
  });

export function inboxTabsFor({ role, keys }: InboxTabsInput): InboxTabsView {
  const { tabs, teamStrip } = TABS_BY_ROLE[role];
  const held = tabs.filter(({ needs }) => needs === null || keys.includes(needs));
  return { tabs: held.map(({ tab }) => tab), teamStrip };
}
