import { Dialog, FormAlert, t } from '@ab/web-kit';
import { PermissionMatrix } from '@/features/people/roles/PermissionMatrix';
import { RoleActions } from './RoleActions';
import type { RoleDialogProps } from './RoleDialog.types';
import { RoleFields } from './RoleFields';
import { useRoleDialog } from './use-role-dialog';

/** Create or edit a role in the side panel: names, base role (fixed once created), the matrix. */
export function RoleDialog(props: RoleDialogProps) {
  const { role, onClose } = props;
  const dialog = useRoleDialog(props);
  const { view, formId, form } = dialog;
  return (
    <Dialog
      title={view.title}
      onClose={onClose}
      wide
      hint={view.hint}
      actions={
        <RoleActions
          formId={formId}
          canDelete={view.canDelete}
          confirming={dialog.confirming}
          deleting={dialog.deleting}
          onDelete={dialog.onDelete}
          resettable={view.resettable}
          onReset={dialog.onReset}
          onResetError={dialog.onResetError}
          saving={dialog.saving}
          onClose={onClose}
        />
      }
    >
      <form id={formId} className="grid gap-4" onSubmit={dialog.submit} noValidate>
        <RoleFields
          form={form}
          nameError={dialog.nameError}
          locked={role !== null}
          baseHint={view.baseHint}
          onNameAr={dialog.setNameAr}
          onNameEn={dialog.setNameEn}
          onBaseRole={dialog.setBaseRole}
        />
        <h3 className="text-sm font-bold text-ink">{t.permissions.page.permissions}</h3>
        <PermissionMatrix
          value={form.permissions}
          disabled={view.fixedGrants}
          onToggle={dialog.toggle}
          onToggleGroup={dialog.toggleGroup}
        />
        {dialog.alert !== null && <FormAlert>{dialog.alert}</FormAlert>}
      </form>
    </Dialog>
  );
}
