import { Module } from '@nestjs/common';
import { StaffContractsModule } from './contracts';
import { StaffEndingModule } from './ending';
import { StaffFileModule } from './file';
import { StaffImportModule } from './import';
import { StaffListModule } from './list';
import { StaffMeModule } from './me';

const PARTS = [StaffContractsModule, StaffEndingModule, StaffFileModule, StaffImportModule, StaffListModule, StaffMeModule];

/** The staff file (docs/81-hr.md §6): the list, a file, contracts, the end of work, the own row. */
@Module({ imports: PARTS })
export class StaffRecordsModule {}
