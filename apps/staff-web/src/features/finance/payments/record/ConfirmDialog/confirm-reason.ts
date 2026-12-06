const MIN_REASON = 3;

/** The issue of a reason the audit log cannot use, or none when no reason is asked. */
export function reasonIssue(reason: string, asked: boolean) {
  return asked && reason.trim().length < MIN_REASON ? { message: 'reason_required' } : undefined;
}
