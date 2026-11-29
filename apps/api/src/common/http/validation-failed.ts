import { BadRequestException } from '@nestjs/common';

export interface IssueRef {
  path: string;
  code: string;
}

/**
 * The 400 of a failed zod parse. The answer keeps its `{ message, issues }` shape; the zod issue
 * codes ride on the exception only, for the activity log (never in the response).
 */
export class ValidationFailed extends BadRequestException {
  constructor(
    body: { message: string; issues: { path: string; message: string }[] },
    readonly refs: IssueRef[],
  ) {
    super(body);
  }
}
