import { Module } from '@nestjs/common';
import { StaffContractsModule } from './contracts';
import { StaffFileModule } from './file';
import { StaffListModule } from './list';

const PARTS = [StaffContractsModule, StaffFileModule, StaffListModule];

/** The staff file (docs/81-hr.md §6): the list, a file, contracts, the end of work, the own row. */
@Module({ imports: PARTS })
export class StaffRecordsModule {}
