import { Button, Dialog, FormAlert, t } from '@ab/web-kit';
import type { RenewalOnDialogProps } from './RenewalOnDialog.types';
import { RenewalOldReminder } from './RenewalOldReminder';
import { RenewalPreviewList } from './RenewalPreviewList';
import { RenewalProblems } from './RenewalProblems';
import { useRenewalOnDialog } from './use-renewal-on-dialog';

/** Before the renewal link goes on: what it starts, what must stop first, whom it would reach. */
export function RenewalOnDialog(props: RenewalOnDialogProps) {
  const { title, preview, isListed, problems, problemsId, old, bellOff, yes, refused } =
    useRenewalOnDialog(props);
  return (
    <Dialog
      layout="center"
      title={title}
      glyph={{ tone: 'act', shape: 'hollow' }}
      onClose={props.onClose}
      actions={
        <>
          <Button variant="secondary" data-autofocus onClick={props.onClose}>
            {t.common.cancel}
          </Button>
          <Button
            variant="primary"
            disabled={!yes.isReady}
            aria-describedby={yes.heldBy}
            onClick={yes.confirm}
          >
            {t.notificationRules.familyOn.yes}
          </Button>
        </>
      }
    >
      <div className="grid gap-4">
        {/* In the part that scrolls: as the description it would hold half of a small phone. */}
        <p className="text-sm text-ink-2">{t.paymentLinks.auto.preview.intro}</p>
        {refused !== null && <FormAlert>{refused}</FormAlert>}
        <RenewalProblems id={problemsId} problems={problems} />
        <RenewalOldReminder {...old} />
        {bellOff !== null && <p className="text-sm text-ink-2">{bellOff}</p>}
        {isListed && <RenewalPreviewList preview={preview} />}
      </div>
    </Dialog>
  );
}
