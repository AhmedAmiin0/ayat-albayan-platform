import { ConfirmSwitchDialog, t } from '@ab/web-kit';
import { OlderClients } from '@/features/people/staff/settings/PartsTab/OlderClients';
import type { TurnOnDialogProps } from './TurnOnDialog.types';

/** Asked before a part is turned on: turning it off again does not bring everything back. */
export function TurnOnDialog({ part, onYes, onClose }: TurnOnDialogProps) {
  return (
    <ConfirmSwitchDialog
      title={t.hr.settingsPage.older.ask.replace('{part}', t.hr.parts[part].name)}
      description={t.hr.parts[part].desc}
      yes={t.hr.settingsPage.older.yes}
      onYes={() => onYes(part)}
      onClose={onClose}
      pending={false}
      failed={false}
    >
      <OlderClients />
    </ConfirmSwitchDialog>
  );
}
