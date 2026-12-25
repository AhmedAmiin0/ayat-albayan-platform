import { Cartouche, FormAlert, PageHead, StackedBar, StatusChip, t } from '@ab/web-kit';
import type { CampaignReportProps } from './CampaignReport.types';
import { PeopleTable } from './PeopleTable';
import { ReportActions } from './ReportActions';
import { useCampaignReport } from './use-campaign-report';

/** The BroadcastReport board: the state, one bar of results, one table of people. */
export function CampaignReport(props: CampaignReportProps) {
  const v = useCampaignReport(props);
  return (
    <>
      <PageHead>
        <Cartouche>{props.campaign.name}</Cartouche>
        <StatusChip tone={v.state.tone} glyph={v.state.glyph} label={v.state.label} />
        <ReportActions
          canPause={v.canPause}
          canResume={v.canResume}
          canCancel={v.canCancel}
          busy={v.busy}
          onPause={v.pause}
          onResume={v.resume}
          onCancel={v.cancel}
        />
      </PageHead>
      {v.held && <FormAlert>{v.held}</FormAlert>}
      {v.waiting && <p className="text-sm text-ink-2">{v.waiting}</p>}
      {v.error && <FormAlert>{v.error}</FormAlert>}
      <div className="my-4">
        <StackedBar label={t.crm.campaigns.report.title} segments={v.segments} empty="—" />
      </div>
      <p className="mb-3 text-xs text-ink-3">{t.crm.campaigns.uncertainHint}</p>
      {v.names && <PeopleTable id={props.campaign.id} />}
      {!v.names && <p className="text-sm text-ink-3">{t.crm.campaigns.review.countsOnly}</p>}
    </>
  );
}
