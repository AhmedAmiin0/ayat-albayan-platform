import { Button, t } from '@ab/web-kit';
import type { DescriptionActionsProps } from './DescriptionActions.types';

export function DescriptionActions({ formId, saving, onClose }: DescriptionActionsProps) {
  const label = saving ? t.common.saving : t.settingsValues.describe.save;
  return (
    <>
      <Button type="button" variant="ghost" onClick={onClose}>
        {t.common.cancel}
      </Button>
      <Button type="submit" form={formId} disabled={saving}>
        {label}
      </Button>
    </>
  );
}
