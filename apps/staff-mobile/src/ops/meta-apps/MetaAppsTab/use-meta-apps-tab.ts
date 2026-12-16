import type { MetaAppView } from '@ab/shared';
import { useState } from 'react';
import { usePermissions } from '@ab/mobile-kit';
import { useMetaApps } from '@/ops/meta-apps/use-meta-apps';
import { latestApp, tabForm } from './meta-apps-tab.helpers';
import type { Editing } from './MetaAppsTab.types';

/** The list, or the form of one app; an edited app is read fresh after each save. */
export function useMetaAppsTab() {
  const canManage = usePermissions()('numbers.manage');
  const apps = useMetaApps();
  const [editing, setEditing] = useState<Editing | null>(null);
  return {
    canManage,
    form: editing ? tabForm(latestApp(apps.data, editing.app)) : null,
    add: () => setEditing({ app: null }),
    edit: (next: MetaAppView) => setEditing({ app: next }),
    close: () => setEditing(null),
  };
}
