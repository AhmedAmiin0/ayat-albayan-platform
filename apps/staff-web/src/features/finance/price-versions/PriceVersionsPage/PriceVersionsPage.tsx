import {
  Button,
  Cartouche,
  EmptyState,
  FormAlert,
  HeadActions,
  ListSkeleton,
  PageHead,
  Toast,
  t,
} from '@ab/web-kit';
import { NewVersionForm } from './NewVersionForm';
import { PriceTableView } from './PriceTableView';
import { usePriceVersionsPage } from './use-price-versions-page';
import { VersionList } from './VersionList';

/** docs/71 Part 4: versions are only added; old students keep theirs until their plan changes. */
export function PriceVersionsPage() {
  const v = usePriceVersionsPage();
  return (
    <>
      <PageHead className="mb-2">
        <Cartouche>{t.priceVersions.title}</Cartouche>
        <span className="text-xs text-ink-3">{t.priceVersions.kicker}</span>
        {v.canDraft && (
          <HeadActions
            primary={
              <Button type="button" onClick={v.startDraft}>
                {t.priceVersions.newVersion}
              </Button>
            }
          />
        )}
      </PageHead>
      <p className="mb-4 max-w-prose text-body text-pretty text-ink-2">
        {t.priceVersions.subtitle}
      </p>
      {v.failed && <FormAlert>{t.common.loadFailed}</FormAlert>}
      {v.loading && <ListSkeleton />}
      {v.empty && <EmptyState title={t.priceVersions.empty} />}
      <div className="grid gap-8">
        {v.draftSource && (
          <NewVersionForm
            source={v.draftSource}
            onCancel={v.stopDraft}
            onPublished={v.published}
          />
        )}
        {v.shown && (
          <div className="grid items-start gap-x-10 gap-y-6 lg:grid-cols-3">
            <VersionList versions={v.list} shownId={v.shown.id} onPick={v.pick} />
            <div className="min-w-0 lg:col-span-2">
              <PriceTableView version={v.shown} />
            </div>
          </div>
        )}
      </div>
      {v.notice && <Toast message={v.notice} onDismiss={v.dismiss} />}
    </>
  );
}
