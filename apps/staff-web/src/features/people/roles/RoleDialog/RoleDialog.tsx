import { Dialog, FormAlert, t } from '@ab/web-kit';
import { PermissionMatrix } from '@/features/people/roles/PermissionMatrix';
import { RoleActions } from './RoleActions';
import type { RoleDialogProps } from './RoleDialog.types';
import { RoleFields } from './RoleFields';
import { useRoleDialog } from './use-role-dialog';

/** Create or edit a role in the side panel: names, base role (fixed once created), the matrix. */
export function RoleDialog(props: RoleDialogProps) {
  const dialog = useRoleDialog(props);
  return (
    <Dialog
      title={dialog.view.title}
      onClose={props.onClose}
      wide
      hint={dialog.view.hint}
      actions={
        <RoleActions
          formId={dialog.formId}
          canDelete={dialog.view.canDelete}
          confirming={dialog.confirming}
          deleting={dialog.deleting}
          onDelete={dialog.onDelete}
          resettable={dialog.view.resettable}
          onReset={dialog.onReset}
          onResetError={dialog.onResetError}
          saving={dialog.saving}
          onClose={props.onClose}
        />
      }
    >
      <form id={dialog.formId} className="grid gap-4" onSubmit={dialog.submit} noValidate>
        <RoleFields
          form={dialog.form}
          nameError={dialog.nameError}
          locked={props.role !== null}
          baseHint={dialog.view.baseHint}
          onNameAr={dialog.setNameAr}
          onNameEn={dialog.setNameEn}
          onBaseRole={dialog.setBaseRole}
        />
        <h3 className="text-sm font-bold text-ink">{t.permissions.page.permissions}</h3>
        <PermissionMatrix
          value={dialog.form.permissions}
          disabled={dialog.view.fixedGrants}
          onToggle={dialog.toggle}
          onToggleGroup={dialog.toggleGroup}
        />
        {dialog.alert !== null && <FormAlert>{dialog.alert}</FormAlert>}
      </form>
    </Dialog>
  );
}
