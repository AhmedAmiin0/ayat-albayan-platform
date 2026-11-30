import { Button, t } from '@ab/web-kit';
import { RoleResetButton } from '@/features/people/roles/RoleResetButton';
import type { RoleActionsProps } from './RoleActions.types';

const P = t.permissions.page;

export function RoleActions(props: RoleActionsProps) {
  const { confirming, resettable } = props;
  const deleteVariant = confirming ? 'danger' : 'danger-quiet';
  const deleteLabel = confirming ? P.deleteConfirm : P.delete;
  return (
    <>
      {props.canDelete && (
        <Button
          type="button"
          variant={deleteVariant}
          disabled={props.deleting}
          onClick={props.onDelete}
        >
          {deleteLabel}
        </Button>
      )}
      {resettable && (
        <RoleResetButton role={resettable} onReset={props.onReset} onError={props.onResetError} />
      )}
      <Button type="button" variant="ghost" onClick={props.onClose}>
        {P.cancel}
      </Button>
      <Button type="submit" form={props.formId} disabled={props.saving}>
        {P.save}
      </Button>
    </>
  );
}
