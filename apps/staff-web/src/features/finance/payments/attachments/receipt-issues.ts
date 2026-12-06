import type { ApiIssue } from '@ab/core';
import { receiptProblem } from './ReceiptField';

/** A picked receipt the upload would refuse, as an issue under the form's `file` field. */
export function receiptIssues(file: File | null, maxBytes: number): ApiIssue[] {
  const problem = receiptProblem(file, maxBytes);
  return problem === null ? [] : [{ path: 'file', message: problem }];
}
