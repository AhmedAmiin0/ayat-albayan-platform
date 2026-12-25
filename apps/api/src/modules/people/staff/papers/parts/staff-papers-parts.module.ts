import { Module } from '@nestjs/common';
import { DriveBackupModule } from '@/modules/platform/drive-backup';
import { StaffPaperAdding } from '@/modules/people/staff/papers/adding';
import { StaffPaperFiles, StaffPaperOpening } from '@/modules/people/staff/papers/files';
import { StaffPapersBell } from '@/modules/people/staff/papers/notices';
import { StaffPapersView } from '@/modules/people/staff/papers/shown';
import {
  PaperKindsRepo,
  PaperNoticesRepo,
  StaffOpensRepo,
  StaffPapersRepo,
} from '@/modules/people/staff/papers/store';
import { StaffAccessModule } from '@/modules/people/staff/records';

const PARTS = [
  ...[StaffPapersRepo, StaffOpensRepo, PaperKindsRepo, PaperNoticesRepo],
  ...[StaffPaperFiles, StaffPaperOpening, StaffPaperAdding, StaffPapersView, StaffPapersBell],
];

/** What the office's papers, the own ones, their kinds and the reminders all use. */
@Module({
  imports: [StaffAccessModule, DriveBackupModule],
  providers: PARTS,
  exports: [...PARTS, StaffAccessModule],
})
export class StaffPapersPartsModule {}
