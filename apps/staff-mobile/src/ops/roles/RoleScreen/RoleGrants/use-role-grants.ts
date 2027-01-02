import type { Permission } from '@ab/catalog';
import { t, usePublicConfig } from '@ab/mobile-kit';
import { shownPermissionGroups } from '@ab/shared';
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
import { askDiscard } from '@/ops/roles/discard-alert';
import { useDiscardGuard } from '@/ops/roles/use-discard-guard';
import { useRoleWrites } from '@/ops/roles/use-role-writes';
import type { GrantsDraft, RoleGrantsProps, RoleGrantsState } from './RoleGrants.types';

/**
 * The grants being edited: a draft over the saved ones until Save or a restore answers. It keeps
 * what the role held at its first change: a later reading may bring rights nobody saw here.
 */
export function useRoleGrants({ role }: RoleGrantsProps): RoleGrantsState {
  const [draft, setDraft] = useState<GrantsDraft | null>(null);
  const [notice, setNotice] = useState<RoleNotice | null>(null);
  const [asking, setAsking] = useState(false);
  const config = usePublicConfig();
  const writes = useRoleWrites((done) => {
    setDraft(null);
    setAsking(false);
    setNotice(done);
  });
  const kind = roleKind(role);
  const { grants, seen } = draft ?? { grants: role.permissions, seen: role.permissions };
  const dirty = grantsChanged(grants, role.permissions);
  useDiscardGuard(dirty, askDiscard);
  const edit = (next: Permission[]) => {
    setNotice(null);
    setDraft({ grants: next, seen });
  };
  return {
    hint: kindHint(kind),
    rows: grantRows(shownPermissionGroups(config)),
    grants,
    locked: grantsLocked(kind),
    toggle: (key) => edit(toggleGrant(grants, key)),
    toggleArea: (keys) => edit(toggleArea(grants, keys)),
    actions: {
      dirty,
      saving: writes.saving,
      error: writes.error ? roleErrorText(writes.error) : undefined,
      notice: notice ? t.permissions.page[notice] : undefined,
      onSave: () => writes.save({ id: role.id, permissions: [...grants], seen: [...seen] }),
    },
    reset: {
      reset: resetStep(kind, asking),
      resetting: writes.resetting,
      onAskReset: () => setAsking(true),
      onCancelReset: () => setAsking(false),
      onReset: () => writes.reset(role.id),
    },
  };
}
