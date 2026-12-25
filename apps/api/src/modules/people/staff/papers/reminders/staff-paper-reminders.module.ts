import { Module } from '@nestjs/common';
import { StaffPapersPartsModule } from '@/modules/people/staff/papers/parts';
import { StaffPaperReminders } from './staff-paper-reminders';
import { StaffPaperRemindersJob } from './staff-paper-reminders.job';

@Module({
  imports: [StaffPapersPartsModule],
  providers: [StaffPaperReminders, StaffPaperRemindersJob],
})
export class StaffPaperRemindersModule {}
