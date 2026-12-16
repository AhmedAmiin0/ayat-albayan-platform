import { permissionSchema } from '@ab/catalog';
import { z } from 'zod';

/** fixedAdmin holds every grant; portal: the family roles' fixed grants; editable: system. */
const ROLE_KINDS = ['fixedAdmin', 'portal', 'editable', 'custom'] as const;
export const roleKindSchema = z.enum(ROLE_KINDS);
export type RoleKind = z.infer<typeof roleKindSchema>;

/** The line under the actions after a write went through. */
const ROLE_NOTICES = ['saved', 'resetDone'] as const;
export const roleNoticeSchema = z.enum(ROLE_NOTICES);
export type RoleNotice = z.infer<typeof roleNoticeSchema>;

/** «Restore defaults»: not offered, offered, or its question open. */
const RESET_STEPS = ['hidden', 'offer', 'asking'] as const;
export const resetStepSchema = z.enum(RESET_STEPS);
export type ResetStep = z.infer<typeof resetStepSchema>;

/** The refusals of the roles API that have their own words (permissions.page.errors). */
const ROLE_ERRORS = [
  'role_in_use',
  'system_role',
  'admin_role_fixed',
  'portal_role_fixed',
  'last_admin',
  'self_lockout',
  'permission_not_held',
  'not_staff',
  'not_system_role',
] as const;
export const roleErrorSchema = z.enum(ROLE_ERRORS);

/** The grants that carry a hint under their name (permissions.hints). */
export const grantHintsSchema = z.partialRecord(permissionSchema, z.string());
