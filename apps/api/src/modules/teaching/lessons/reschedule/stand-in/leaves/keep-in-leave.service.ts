import { Injectable } from '@nestjs/common';
import { httpError } from '@/common/http/errors';
import { KEEP_REFUSALS } from './keep-answer.schemas';
import { LeavesRepo } from './leaves.repo';
import type { KeepInput } from './leaves.types';

/** POST /lessons/:id/keep-in-leave, «as usual»: the lesson is asked about no more. */
@Injectable()
export class KeepInLeave {
  constructor(private readonly leaves: LeavesRepo) {}

  /** True when this press is the answer; false when the lesson had it already. */
  async keep(input: KeepInput): Promise<boolean> {
    const answer = await this.leaves.keep(input);
    const refusal = KEEP_REFUSALS[answer];
    if (refusal) throw httpError(refusal.status, refusal.code);
    return answer === 'kept';
  }
}
