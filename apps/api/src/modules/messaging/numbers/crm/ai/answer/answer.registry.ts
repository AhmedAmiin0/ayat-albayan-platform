import type { CrmAnswerProvider } from '@ab/settings';
import { Inject, Injectable } from '@nestjs/common';
import { AnswersSettings } from '@/modules/messaging/numbers/crm/ai/settings/answers.settings';
import type { AnswerPort } from './answer.port';

export type AnswerAdapters = Readonly<Record<CrmAnswerProvider, AnswerPort>>;
export const ANSWER_ADAPTERS = Symbol('ANSWER_ADAPTERS');

/** The adapter of the provider setting; a second provider is one more entry here. */
@Injectable()
export class AnswerRegistry {
  constructor(
    @Inject(ANSWER_ADAPTERS) private readonly adapters: AnswerAdapters,
    private readonly settings: AnswersSettings,
  ) {}

  async port(): Promise<AnswerPort> {
    return this.adapters[(await this.settings.read()).crm_answers_provider];
  }
}
