import type { ApiIssue } from '@ab/core';

/** The stepper stops at the max, but a refetch after `used_before_changed` can lower it. */
export function usedBeforeIssues(value: { lessonsUsedBefore: number }, max: number): ApiIssue[] {
  return value.lessonsUsedBefore > max
    ? [{ path: 'lessonsUsedBefore', message: 'used_before_too_many' }]
    : [];
}
