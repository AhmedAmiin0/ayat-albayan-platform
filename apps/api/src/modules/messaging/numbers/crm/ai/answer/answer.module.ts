import { Module } from '@nestjs/common';
import { AnswersKey, AnswersSettings } from '@/modules/messaging/numbers/crm/ai/settings';
import {
  ANSWER_KEY,
  ANSWER_MODEL_SOURCE,
  CLAUDE_FACTORY,
  ClaudeAnswerAdapter,
  claudeClient,
} from './answer.claude.adapter';
import { ANSWER_ADAPTERS, AnswerRegistry } from './answer.registry';
import type { AnswerAdapters } from './answer.types';

/** The provider behind its port; tests override ANSWER_ADAPTERS with the fake adapter. */
@Module({
  providers: [
    AnswersKey,
    AnswersSettings,
    { provide: CLAUDE_FACTORY, useValue: (key: string) => claudeClient({ key }) },
    { provide: ANSWER_KEY, useExisting: AnswersKey },
    { provide: ANSWER_MODEL_SOURCE, useExisting: AnswersSettings },
    ClaudeAnswerAdapter,
    {
      provide: ANSWER_ADAPTERS,
      useFactory: (claude: ClaudeAnswerAdapter): AnswerAdapters => ({ claude }),
      inject: [ClaudeAnswerAdapter],
    },
    AnswerRegistry,
  ],
  exports: [AnswerRegistry, AnswersKey, AnswersSettings],
})
export class AnswerModule {}
