import { Button, ButtonRow, t } from '@ab/web-kit';
import type { ReportActionsProps } from './ReportActions.types';

/** The moves the state allows: pause, resume, cancel (held and done are the job's). */
export function ReportActions(p: ReportActionsProps) {
  const A = t.crm.campaigns.actions;
  return (
    <ButtonRow className="ms-auto">
      {p.canResume && (
        <Button onClick={p.onResume} disabled={p.busy}>
          {A.resume}
        </Button>
      )}
      {p.canPause && (
        <Button variant="secondary" onClick={p.onPause} disabled={p.busy}>
          {A.pause}
        </Button>
      )}
      {p.canCancel && (
        <Button variant="danger-quiet" onClick={p.onCancel} disabled={p.busy}>
          {A.cancel}
        </Button>
      )}
    </ButtonRow>
  );
}
