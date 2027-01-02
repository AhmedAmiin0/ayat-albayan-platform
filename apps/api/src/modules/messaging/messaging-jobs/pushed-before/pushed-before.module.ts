import { Module } from '@nestjs/common';
import { SameHourModule } from '@/modules/teaching/lesson-links';
import { PushedBefore } from './pushed-before';
import { PushedBeforeRepo } from './pushed-before.repo';

@Module({
  imports: [SameHourModule],
  providers: [PushedBefore, PushedBeforeRepo],
  exports: [PushedBefore],
})
export class PushedBeforeModule {}
