import { Button, Dialog, FormAlert, t } from '@ab/web-kit';
import type { RenewalOnDialogProps } from './RenewalOnDialog.types';
import { RenewalPreviewList } from './RenewalPreviewList';
import { RenewalProblems } from './RenewalProblems';
import { useRenewalOnDialog } from './use-renewal-on-dialog';

/** Before the package renewal goes on: what it would have done with the packages just finished. */
export function RenewalOnDialog(props: RenewalOnDialogProps) {
  const { preview, isListed, problems, problemsId, heldBy, mayConfirm, confirm, refused } =
    useRenewalOnDialog(props);
  return (
    <Dialog
      layout="center"
      title={t.paymentLinks.auto.preview.title}
      glyph={{ tone: 'act', shape: 'hollow' }}
      description={t.paymentLinks.auto.preview.intro}
      onClose={props.onClose}
      actions={
        <>
          <Button variant="secondary" data-autofocus onClick={props.onClose}>
            {t.common.cancel}
          </Button>
          <Button
            variant="danger-quiet"
            disabled={!mayConfirm}
            aria-describedby={heldBy}
            onClick={confirm}
          >
            {t.notificationRules.familyOn.yes}
          </Button>
        </>
      }
    >
      <div className="grid gap-4">
        {refused !== null && <FormAlert>{refused}</FormAlert>}
        <RenewalProblems id={problemsId} problems={problems} />
        {isListed && <RenewalPreviewList preview={preview} />}
      </div>
    </Dialog>
  );
}
