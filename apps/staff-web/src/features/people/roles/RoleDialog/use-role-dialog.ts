import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useId, useState, type SubmitEvent } from 'react';
import { t } from '@ab/web-kit';
import { apiErrorText } from '@/features/finance/subscriptions';
import { deleteRole, ROLES_KEY, saveRole, type RoleView } from '@/features/people/roles/api';
import {
  roleBody,
  roleForm,
  toggleGroup,
  togglePermission,
  type RoleForm,
} from '@/features/people/roles/role-form';
import type { Permission } from '@ab/catalog';
import type { RoleDialogProps } from './RoleDialog.types';
import { baseRoleOf, roleDialogView } from './role-dialog-view';

const P = t.permissions.page;

export function useRoleDialog({ role, onClose }: RoleDialogProps) {
  const queryClient = useQueryClient();
  const [form, setForm] = useState<RoleForm>(() => roleForm(role));
  const [nameError, setNameError] = useState<string | undefined>();
  const [confirming, setConfirming] = useState(false);
  const [resetError, setResetError] = useState<unknown>(null);
  const view = roleDialogView(role);
  const done = async () => {
    await queryClient.invalidateQueries({ queryKey: ROLES_KEY });
    onClose();
  };
  const save = useMutation({ mutationFn: saveRole, onSuccess: done });
  const remove = useMutation({ mutationFn: deleteRole, onSuccess: done });
  const submit = (e: SubmitEvent) => {
    e.preventDefault();
    const r = roleBody(form, { creating: !role, fixedGrants: view.fixedGrants });
    setNameError(r.ok ? undefined : P.nameRequired);
    if (r.ok) save.mutate({ id: role?.id ?? null, body: r.body });
  };
  const failed = save.error ?? remove.error ?? resetError;
  return {
    formId: useId(),
    form,
    view,
    nameError,
    confirming,
    saving: save.isPending,
    deleting: remove.isPending,
    submit,
    onDelete: () => (confirming && role ? remove.mutate(role.id) : setConfirming(true)),
    onReset: (reset: RoleView) => setForm((f) => ({ ...f, permissions: [...reset.permissions] })),
    onResetError: setResetError,
    setNameAr: (name_ar: string) => setForm({ ...form, name_ar }),
    setNameEn: (name_en: string) => setForm({ ...form, name_en }),
    setBaseRole: (value: string) => setForm({ ...form, base_role: baseRoleOf(value) }),
    toggle: (p: Permission) => setForm((f) => togglePermission(f, p)),
    toggleGroup: (keys: readonly Permission[]) => setForm((f) => toggleGroup(f, keys)),
    alert: failed ? apiErrorText(failed, { ...P.errors }) : null,
  };
}
