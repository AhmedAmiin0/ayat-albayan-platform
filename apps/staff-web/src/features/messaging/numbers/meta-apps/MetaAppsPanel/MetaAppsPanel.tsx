import { Button, t } from '@ab/web-kit';
import { MetaAppCard } from '@/features/messaging/numbers/meta-apps/MetaAppCard';
import { MetaAppFormDialog } from '@/features/messaging/numbers/meta-apps/MetaAppFormDialog';
import type { MetaAppsPanelProps } from './MetaAppsPanel.types';
import { useMetaAppsPanel } from './use-meta-apps-panel';

/** Meta app settings saved once and linked to numbers (docs/71 part 1); secrets are write-only. */
export function MetaAppsPanel({ manage }: MetaAppsPanelProps) {
  const { apps, failed, empty, adding, startAdding, stopAdding } = useMetaAppsPanel();
  return (
    <div className="grid gap-4">
      <p className="max-w-prose text-xs text-ink-3">{t.metaApps.intro}</p>
      {!manage && (
        <p role="note" className="text-xs font-semibold text-ink-2">
          {t.metaApps.readOnly}
        </p>
      )}
      {failed && <p className="text-sm text-ink-2">{t.metaApps.loadError}</p>}
      {empty && <p className="text-sm text-ink-2">{t.metaApps.empty}</p>}
      <div className="grid gap-3 lg:grid-cols-2">
        {apps.map((view) => (
          <MetaAppCard key={view.id} view={view} manage={manage} />
        ))}
      </div>
      {manage && (
        <Button size="sm" variant="secondary" className="justify-self-start" onClick={startAdding}>
          {t.metaApps.actions.add}
        </Button>
      )}
      {adding && <MetaAppFormDialog onClose={stopAdding} />}
    </div>
  );
}
