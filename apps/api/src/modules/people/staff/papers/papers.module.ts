import { Module } from '@nestjs/common';
import { PaperKindsModule } from './kinds';
import { OfficePapersModule } from './office';
import { OwnPapersModule } from './own';
import { StaffPaperRemindersModule } from './reminders';

/** The staff papers (docs/81-hr.md §6): the office's side, the own side, the kinds, reminders. */
@Module({
  imports: [OfficePapersModule, OwnPapersModule, PaperKindsModule, StaffPaperRemindersModule],
})
export class StaffPapersModule {}
