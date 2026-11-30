import { BadRequestException } from '@nestjs/common';
import type { ApiIssue } from '@ab/core';

export interface IssueRef {
  path: string;
  code: string;
}

/**
 * The 400 of a failed zod parse: `{ message, issues }` in the shared issue shape. `refs` keeps only
 * paths and zod codes for the activity log, which never stores an issue message.
 */
export class ValidationFailed extends BadRequestException {
  constructor(
    body: { message: string; issues: ApiIssue[] },
    readonly refs: IssueRef[],
  ) {
    super(body);
  }
}
