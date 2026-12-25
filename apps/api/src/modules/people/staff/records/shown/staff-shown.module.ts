import { Module } from '@nestjs/common';
import { StaffAccessModule } from '@/modules/people/staff/records/access';
import { StaffContractsView } from './staff-contracts-view';
import { StaffFaces } from './staff-faces';
import { StaffFileView } from './staff-file-view';
import { StaffPapersChips } from './staff-papers-chips';

const VIEWS = [StaffPapersChips, StaffFaces, StaffContractsView, StaffFileView];

/** What the list, the file and the own page show of a person beside the row itself. */
@Module({
  imports: [StaffAccessModule],
  providers: VIEWS,
  exports: [...VIEWS, StaffAccessModule],
})
export class StaffShownModule {}
