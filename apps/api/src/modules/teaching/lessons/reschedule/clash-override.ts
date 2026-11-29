import { conflict } from '@/common/http/errors';

interface Override {
  reason: string;
}

/** 409 conflict with the clashes, unless the admin gave an override reason (R-SCH-04). */
export const assertClashesOverridden = (
  conflicts: readonly object[],
  override: Override | undefined,
): void => {
  if (conflicts.length > 0 && !override) throw conflict('conflict', { conflicts });
};

/** The reason stored on the moved lesson: only when it clashed, else null. */
export const overrideReasonOf = (
  conflicts: readonly object[],
  override: Override | undefined,
): string | null => (conflicts.length > 0 ? (override?.reason ?? null) : null);
