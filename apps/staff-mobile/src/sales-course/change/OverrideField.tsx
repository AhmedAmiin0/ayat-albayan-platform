import type { Conflict } from '@ab/schedule';
import { useState, type ReactNode } from 'react';
import { t, Field } from '@ab/mobile-kit';
import type { ChangeTarget } from './change-body';

interface OverrideInput {
  target: ChangeTarget | undefined;
  check: { isSuccess: boolean; data: { conflicts: Conflict[] } | undefined };
}

const hasClashes = ({ data }: OverrideInput['check']) => (data?.conflicts.length ?? 0) > 0;

/** The typed reason, only when this user may override and wrote one. */
const typedReason = (allowed: boolean, value: string) =>
  allowed && value.trim() !== '' ? value.trim() : undefined;

/** Blocked until a clean check; only the admin may override a clash with a reason (R-SCH-04). */
export function useOverride({ target, check }: OverrideInput): {
  field: ReactNode;
  reason: string | undefined;
  blocked: boolean;
} {
  const [value, setValue] = useState('');
  const clashes = hasClashes(check);
  const none = { field: null, reason: undefined, blocked: !check.isSuccess };
  if (!check.isSuccess || !clashes) return none;
  const allowed = target?.override === true;
  const reason = typedReason(allowed, value);
  const label = t.courseActions.overrideReason;
  const field = allowed ? <Field label={label} value={value} onChangeText={setValue} /> : null;
  return { field, reason, blocked: reason === undefined };
}
