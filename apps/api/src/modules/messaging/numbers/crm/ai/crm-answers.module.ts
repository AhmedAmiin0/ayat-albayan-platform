import { Module } from '@nestjs/common';
import { DraftModule } from './draft';
import { AnswersJobsModule } from './jobs';
import { KnowledgeModule } from './knowledge';
import { AnswersSettingsModule } from './settings';
import { UseModule } from './use';

/**
 * Suggested answers (docs/77 §8): every route behind @CrmSection('ai'), 404 while
 * crm_ai_enabled is off. Nothing here sends a message; a person sends every draft.
 */
@Module({
  imports: [DraftModule, KnowledgeModule, AnswersSettingsModule, UseModule, AnswersJobsModule],
})
export class CrmAnswersModule {}
