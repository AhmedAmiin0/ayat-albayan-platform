import type { Permission } from '@ab/catalog';
import { t } from '@ab/mobile-kit';
import { useState } from 'react';
import {
  grantRows,
  grantsChanged,
  grantsLocked,
  resetStep,
  roleKind,
  toggleArea,
  toggleGrant,
} from '@/ops/roles/role-grants';
import { kindHint, roleErrorText } from '@/ops/roles/role-text';
import type { RoleNotice } from '@/ops/roles/role.schemas';
import { useRoleWrites } from '@/ops/roles/use-role-writes';
import type { RoleGrantsProps, RoleGrantsState } from './RoleGrants.types';

/** The grants being edited: a draft over the saved ones until Save or a restore answers. */
export function useRoleGrants({ role }: RoleGrantsProps): RoleGrantsState {
  const [draft, setDraft] = useState<Permission[] | null>(null);
  const [notice, setNotice] = useState<RoleNotice | null>(null);
  const [asking, setAsking] = useState(false);
  const writes = useRoleWrites((done) => {
    setDraft(null);
    setAsking(false);
    setNotice(done);
  });
  const kind = roleKind(role);
  const grants = draft ?? role.permissions;
  const edit = (next: Permission[]) => {
    setNotice(null);
    setDraft(next);
  };
  return {
    hint: kindHint(kind),
    rows: grantRows(),
    grants,
    locked: grantsLocked(kind),
    toggle: (key) => edit(toggleGrant(grants, key)),
    toggleArea: (keys) => edit(toggleArea(grants, keys)),
    actions: {
      dirty: grantsChanged(grants, role.permissions),
      reset: resetStep(kind, asking),
      saving: writes.saving,
      resetting: writes.resetting,
      error: writes.error ? roleErrorText(writes.error) : undefined,
      notice: notice ? t.permissions.page[notice] : undefined,
      onSave: () => writes.save({ id: role.id, permissions: [...grants] }),
      onAskReset: () => setAsking(true),
      onCancelReset: () => setAsking(false),
      onReset: () => writes.reset(role.id),
    },
  };
}
