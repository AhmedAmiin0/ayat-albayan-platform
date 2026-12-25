import type { CrmAnswerUse } from '@ab/shared';
import { Injectable } from '@nestjs/common';
import { AnswersRepo } from '@/modules/messaging/numbers/crm/ai/store';
import { monthWindow } from './use-month';

const ZERO = {
  drafts: 0,
  sent: 0,
  changed: 0,
  refused: 0,
  handed_over: 0,
  tokens_in: 0,
  tokens_out: 0,
};

/** GET /crm/answers/use: one UTC month's counts; no name and no text ever. */
@Injectable()
export class UseService {
  constructor(private readonly answers: AnswersRepo) {}

  async month(asked: string | undefined, now = new Date()): Promise<CrmAnswerUse> {
    const w = monthWindow(asked, now);
    const counts = (await this.answers.use(w.from, w.to)) ?? ZERO;
    return { month: w.month, ...counts };
  }
}
