import { Button, t } from '@ab/web-kit';
import type { SheetActionsProps } from './SheetActions.types';

export function SheetActions({ saving, onCancel, onSave }: SheetActionsProps) {
  const label = saving ? t.settingsValues.saving : t.settingsValues.sheet.save;
  return (
    <>
      <Button variant="ghost" onClick={onCancel}>
        {t.common.cancel}
      </Button>
      <Button disabled={saving} onClick={onSave}>
        {label}
      </Button>
    </>
  );
}
