import type { RenewalProblem } from '@ab/shared';
import { Injectable } from '@nestjs/common';

/** Whether the two templates and the payments are ready to be used. */
@Injectable()
export class RenewalTemplates {
  /** What stands in the way; empty when nothing does. */
  ready(): Promise<RenewalProblem[]> {
    throw new Error('RenewalTemplates is not built');
  }
}
