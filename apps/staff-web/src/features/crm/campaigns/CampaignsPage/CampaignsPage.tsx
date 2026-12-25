import {
  Button,
  Cartouche,
  EmptyState,
  FormAlert,
  PageHead,
  QueryState,
  t,
  Tabs,
} from '@ab/web-kit';
import { CampaignsTable } from './CampaignsTable';
import { useCampaignsPage } from './use-campaigns-page';

/** One table and one scroll area (the BroadcastList board); a tab per state, «اليوم» above. */
export function CampaignsPage() {
  const v = useCampaignsPage();
  if (!v.readable) return <FormAlert>{t.common.notFound}</FormAlert>;
  return (
    <>
      <PageHead>
        <Cartouche>{t.crm.campaigns.title}</Cartouche>
        <div className="ms-auto">
          <Button onClick={v.create} disabled={v.creating}>
            {t.crm.campaigns.new}
          </Button>
        </div>
      </PageHead>
      {v.todayLine && <p className="mb-3 text-sm text-ink-2 tabular-nums">{v.todayLine}</p>}
      <Tabs label={t.crm.campaigns.title} tabs={v.tabs} value={v.tab} onChange={v.setTab} />
      <QueryState
        query={v.list}
        rows={6}
        isEmpty={v.isEmpty}
        empty={
          <EmptyState
            title={t.crm.campaigns.empty.title}
            action={<Button onClick={v.create}>{t.crm.campaigns.new}</Button>}
          >
            {t.crm.campaigns.empty.body}
          </EmptyState>
        }
      >
        {() => <CampaignsTable rows={v.rows} onOpen={v.open} />}
      </QueryState>
      {v.list.hasNextPage && (
        <Button variant="secondary" onClick={() => void v.list.fetchNextPage()}>
          {t.crm.campaigns.loadMore}
        </Button>
      )}
    </>
  );
}
