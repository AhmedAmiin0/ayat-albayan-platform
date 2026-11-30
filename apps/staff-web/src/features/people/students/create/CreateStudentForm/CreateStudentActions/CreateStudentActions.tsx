import { Button, t } from '@ab/web-kit';
import type { CreateStudentActionsProps } from './CreateStudentActions.types';

export function CreateStudentActions({ state, onCancel }: CreateStudentActionsProps) {
  return (
    <state.form.Subscribe selector={(s) => s.isSubmitting}>
      {(submitting) => (
        <>
          <Button type="button" variant="ghost" onClick={onCancel}>
            {t.common.cancel}
          </Button>
          <Button type="submit" form={state.formId} disabled={submitting}>
            {submitting ? t.common.saving : t.common.save}
          </Button>
        </>
      )}
    </state.form.Subscribe>
  );
}
