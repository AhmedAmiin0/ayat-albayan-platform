import { declineLine } from '@ab/client-core';
import { Button } from '@ab/web-kit/components/ui/form/Button';
import { ButtonRow } from '@ab/web-kit/components/ui/layout/button-row';
import { MoveReason } from '@ab/web-kit/schedule/MoveReason';
import type { DeclinePanelProps } from './DeclinePanel.types';
import { A } from './decline-panel.helpers';
import { useDeclinePanel } from './use-decline-panel';

export function DeclinePanel({ lesson, busy, onDecline, onBack }: DeclinePanelProps) {
  const { reason, setReason } = useDeclinePanel();
  return (
    <div className="grid gap-3 rounded-md bg-sunk p-3">
      <p className="text-sm font-semibold">{A.declineTitle}</p>
      <p className="text-sm text-ink-2">{A[declineLine(lesson)]}</p>
      <MoveReason value={reason} onChange={setReason} label={A.reasonLabel} hint="" />
      <ButtonRow>
        <Button type="button" disabled={busy} onClick={() => onDecline(reason.trim())}>
          {A.declineConfirm}
        </Button>
        <Button type="button" variant="secondary" onClick={onBack}>
          {A.back}
        </Button>
      </ButtonRow>
    </div>
  );
}
