import { Module } from '@nestjs/common';
import { AnswersRepo } from '@/modules/messaging/numbers/crm/ai/store';
import { AnswersPurgeJob } from './answers-purge.job';

@Module({ providers: [AnswersRepo, AnswersPurgeJob] })
export class AnswersJobsModule {}
