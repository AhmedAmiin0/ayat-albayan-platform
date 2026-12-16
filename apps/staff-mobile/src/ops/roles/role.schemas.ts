import { z } from 'zod';

/** fixedAdmin holds every grant; portal: the family roles' fixed grants; editable: system. */
export const ROLE_KINDS = ['fixedAdmin', 'portal', 'editable', 'custom'] as const;
export const roleKindSchema = z.enum(ROLE_KINDS);
export type RoleKind = z.infer<typeof roleKindSchema>;

/** The line under the actions after a write went through. */
export const ROLE_NOTICES = ['saved', 'resetDone'] as const;
export const roleNoticeSchema = z.enum(ROLE_NOTICES);
export type RoleNotice = z.infer<typeof roleNoticeSchema>;

/** «Restore defaults»: not offered, offered, or its question open. */
export const RESET_STEPS = ['hidden', 'offer', 'asking'] as const;
export const resetStepSchema = z.enum(RESET_STEPS);
export type ResetStep = z.infer<typeof resetStepSchema>;
