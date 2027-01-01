import { Button, Dialog, t } from '@ab/web-kit';
import { RuleLines } from '@/features/platform/settings/values/gender-rule/RuleLines';
import type { AllowMenDialogProps } from './AllowMenDialog.types';
import { AskLead } from './AskLead';

/** The second yes before men may teach girls: a calm question, not a warning. */
export function AllowMenDialog({ editor, lines }: AllowMenDialogProps) {
  return (
    <Dialog
      compact
      title={t.genderRule.askTitle}
      description={<AskLead />}
      onClose={editor.stopAsking}
      actions={
        <>
          <Button
            variant="secondary"
            data-autofocus
            disabled={editor.isSaving}
            onClick={editor.stopAsking}
          >
            {t.common.cancel}
          </Button>
          <Button disabled={editor.isSaving} onClick={editor.confirm}>
            {t.genderRule.askYes}
          </Button>
        </>
      }
    >
      <h3 className="mb-2 text-sm font-semibold text-ink">{t.genderRule.whatChanges}</h3>
      <RuleLines lines={lines} />
    </Dialog>
  );
}
