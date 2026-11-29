import { notificationRuleCalls } from '@ab/client-core';
import { RULE_ERRORS, type RuleError } from '@ab/shared';
import { ApiError, apiFetch, apiSend } from '@ab/web-kit';
import { z } from 'zod';

const rules = notificationRuleCalls({ apiFetch, apiSend });

/** Why a save failed: the contract's errors, or no permission, or anything else. */
export type RuleFailure = RuleError | 'forbidden' | 'failed';

/** The permission that edits a row (docs/23b §4); reading needs settings.read only. */
export const MANAGE_PERMISSION = 'notifications.manage';

/** Does the signed-in user hold notifications.manage? */
export function canManageNotifications(permissions: readonly string[]): boolean {
  return permissions.includes(MANAGE_PERMISSION);
}

/** PATCH /admin/notifications/:key with only the fields that changed; answers the updated row. */
export const patchRule = rules.update;

const ruleErrorBody = z.object({ message: z.enum(RULE_ERRORS) });

const invalidFailure = (body: unknown): RuleFailure => {
  const parsed = ruleErrorBody.safeParse(body);
  return parsed.success ? parsed.data.message : 'invalid';
};

const BY_STATUS: ReadonlyMap<number, (body: unknown) => RuleFailure> = new Map([
  [428, () => 'confirmation_required'],
  [403, () => 'forbidden'],
  [422, invalidFailure],
]);

/** 428 → confirmation_required; 422 → its message; 403 → forbidden; else failed. */
export function ruleFailure(error: unknown): RuleFailure {
  if (!(error instanceof ApiError)) return 'failed';
  return BY_STATUS.get(error.status)?.(error.body) ?? 'failed';
}
