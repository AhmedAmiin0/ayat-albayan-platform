import { Button, t } from '@ab/web-kit';
import type { RecordActionsProps } from './RecordActions.types';

export function RecordActions({ formId, disabled, submitText, onClose }: RecordActionsProps) {
  return (
    <>
      <Button type="button" variant="ghost" onClick={onClose}>
        {t.common.cancel}
      </Button>
      <Button type="submit" form={formId} disabled={disabled}>
        {submitText}
      </Button>
    </>
  );
}
