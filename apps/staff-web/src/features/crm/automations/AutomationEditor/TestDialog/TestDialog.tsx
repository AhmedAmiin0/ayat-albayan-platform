import { Button, Dialog, FormAlert, SearchInput, t } from '@ab/web-kit';
import { PickSelect } from '@/features/crm/automations/PickSelect';
import type { TestDialogProps } from './TestDialog.types';
import { useTestDialog } from './use-test-dialog';

/** A test run of the live version to a team member's phone only; every wait lasts 30 seconds. */
export function TestDialog(props: TestDialogProps) {
  const v = useTestDialog(props);
  return (
    <Dialog
      title={t.crm.automations.test}
      description={t.crm.automations.testHint}
      onClose={props.onClose}
      actions={
        <Button onClick={v.start} disabled={v.startOff}>
          {t.crm.automations.testSend}
        </Button>
      }
    >
      <div className="grid gap-3">
        <SearchInput
          value={v.search}
          onChange={v.setSearch}
          placeholder={t.crm.automations.testContact}
          aria-label={t.crm.automations.testContact}
        />
        <PickSelect
          label={t.crm.automations.testContact}
          value={v.contact}
          options={v.contacts}
          onPick={v.setContact}
        />
        {v.error && <FormAlert>{v.error}</FormAlert>}
        {v.started && (
          <p role="status" className="text-sm text-ok">
            {t.crm.automations.testStarted}
          </p>
        )}
      </div>
    </Dialog>
  );
}
