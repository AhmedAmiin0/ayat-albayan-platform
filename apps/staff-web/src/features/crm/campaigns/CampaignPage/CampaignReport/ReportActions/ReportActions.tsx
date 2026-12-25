import { Button, ButtonRow, InlineConfirm, t } from '@ab/web-kit';
import type { ReportActionsProps } from './ReportActions.types';
import { useReportActions } from './use-report-actions';

/** The moves the state allows: pause, resume, cancel (held and done are the job's). */
export function ReportActions(p: ReportActionsProps) {
  const v = useReportActions(p);
  if (v.asking) {
    return (
      <InlineConfirm
        message={t.crm.campaigns.actions.cancelConfirm}
        confirmLabel={t.crm.campaigns.actions.cancel}
        cancelLabel={t.crm.campaigns.actions.back}
        tone="danger"
        busy={p.busy}
        onConfirm={v.confirm}
        onCancel={v.keep}
      />
    );
  }
  return (
    <ButtonRow className="ms-auto">
      {p.canResume && (
        <Button onClick={p.onResume} disabled={p.busy}>
          {t.crm.campaigns.actions.resume}
        </Button>
      )}
      {p.canPause && (
        <Button variant="secondary" onClick={p.onPause} disabled={p.busy}>
          {t.crm.campaigns.actions.pause}
        </Button>
      )}
      {p.canCancel && (
        <Button variant="danger-quiet" onClick={v.ask} disabled={p.busy}>
          {t.crm.campaigns.actions.cancel}
        </Button>
      )}
    </ButtonRow>
  );
}
