import { Skeleton, t } from '@ab/web-kit';
import { audienceCounts } from '@/features/platform/settings/pages/communications/overview/overview-counts';
import { AudienceTable } from './AudienceTable';
import { useOverviewWhat } from './use-overview-what';

/** With WhatsApp messaging off the counted rows reach people in the app only (docs/23 §2d). */
export function OverviewWhat({ messagingOn }: { messagingOn: boolean }) {
  const list = useOverviewWhat();
  return (
    <section aria-labelledby="overview-what" className="grid min-w-0 gap-2">
      <h2 id="overview-what" className="text-h4 font-bold">
        {t.communicationsHub.whatTitle}
      </h2>
      {list.isPending && (
        <div aria-busy="true" className="grid gap-2 py-2">
          <span className="sr-only">{t.common.loading}</span>
          <Skeleton className="w-2/3" />
          <Skeleton className="w-1/2" />
        </div>
      )}
      <div aria-live="polite">
        {list.isError && <p className="text-sm text-ink-2">{t.notificationCatalogue.loadError}</p>}
      </div>
      {list.data && <AudienceTable rows={audienceCounts(list.data.entries)} />}
      {list.data && !messagingOn && (
        <p className="text-xs text-ink-3">{t.communicationsHub.inAppOnlyNote}</p>
      )}
    </section>
  );
}
