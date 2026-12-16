import type { Permission, PermissionArea, RoleView } from '@ab/catalog';
import { apiErrorCode } from '@ab/client-core';
import { localizedName } from '@ab/core';
import { locale, t } from '@ab/mobile-kit';
import { z } from 'zod';
import { grantHintsSchema, roleErrorSchema, roleKindSchema, type RoleKind } from './role.schemas';

const HINT_KEYS = z
  .record(roleKindSchema, z.enum(['adminAll', 'portalFixed', 'systemEditable']).nullable())
  .readonly()
  .decode({
    fixedAdmin: 'adminAll',
    portal: 'portalFixed',
    editable: 'systemEditable',
    custom: null,
  });

export const roleName = (role: Pick<RoleView, 'name_ar' | 'name_en'>): string =>
  localizedName({ ar: role.name_ar, en: role.name_en }, locale);

export function roleSummary(role: RoleView): string {
  const P = t.permissions.page;
  const count = P.permissionsCount.replace('{n}', String(role.permissions.length));
  const origin = role.is_system ? P.system : P.custom;
  return [origin, t.activity.roles[role.base_role], count].join(' · ');
}

/** What the admin may change on this role; read at render so label overrides apply. */
export function kindHint(kind: RoleKind): string | undefined {
  const key = HINT_KEYS[kind];
  return key === null ? undefined : t.permissions.page[key];
}

/** The API's refusal (role_in_use, self_lockout…) in words, else the generic failure. */
export function roleErrorText(error: unknown): string {
  const code = roleErrorSchema.safeParse(apiErrorCode(error));
  const words = t.permissions.page.errors;
  return code.success ? words[code.data] : words.generic;
}

export const areaTitle = (area: PermissionArea): string => t.permissions.areas[area];

/** A grant's name and, for a few, what exactly it shows or allows. */
export function grantText(grant: Permission): { label: string; hint: string | undefined } {
  const hints = grantHintsSchema.safeParse(t.permissions.hints);
  return { label: t.permissions.items[grant], hint: hints.data?.[grant] };
}
