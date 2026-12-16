import type { MetaAppView } from '@ab/shared';
import { t } from '@ab/mobile-kit';
import type { TabForm } from './MetaAppsTab.types';

/** The edited app as last read, or as saved while the list has not caught up yet. */
export function latestApp(
  apps: readonly MetaAppView[] | undefined,
  saved: MetaAppView | null,
): MetaAppView | null {
  if (saved === null) return null;
  return apps?.find((a) => a.id === saved.id) ?? saved;
}

export function tabForm(app: MetaAppView | null): TabForm {
  const words = t.metaApps.form;
  return app === null
    ? { app, key: 'new', title: words.addTitle }
    : { app, key: app.id, title: words.editTitle };
}
