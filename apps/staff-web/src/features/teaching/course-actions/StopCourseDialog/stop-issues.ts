import type { ApiIssue } from '@ab/core';
import type { StopFormCheck } from '@ab/client-core';

/**
 * A short reason shows under its field; a money problem on the form line, where the sheet also
 * shows it as it is typed. A stop blocked with nothing to name (no preview) still sends nothing.
 */
export function stopIssues(check: StopFormCheck): ApiIssue[] {
  const reason = check.reason ? [{ path: 'reason', message: 'reason_required' }] : [];
  const money = check.money === null ? [] : [{ path: '', message: check.money }];
  const named = [...reason, ...money];
  const unnamed = check.blocked && named.length === 0;
  return unnamed ? [{ path: '', message: 'generic' }] : named;
}
