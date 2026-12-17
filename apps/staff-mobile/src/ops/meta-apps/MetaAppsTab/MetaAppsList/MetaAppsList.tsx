import { t, ErrorState, InsetGroup, Note } from '@ab/mobile-kit';
import { MetaAppCard } from './MetaAppCard';
import type { MetaAppsListProps } from './MetaAppsList.types';
import { useMetaAppsList } from './use-meta-apps-list';

export function MetaAppsList(props: MetaAppsListProps) {
  const list = useMetaAppsList();
  if (list.failed) return <ErrorState message={t.metaApps.loadError} onRetry={list.retry} />;
  if (!list.apps) return <Note>{t.common.loading}</Note>;
  if (list.apps.length === 0) return <Note>{t.metaApps.empty}</Note>;
  return (
    <InsetGroup>
      {list.apps.map((app) => (
        <MetaAppCard key={app.id} app={app} canManage={props.canManage} onEdit={props.onEdit} />
      ))}
    </InsetGroup>
  );
}
