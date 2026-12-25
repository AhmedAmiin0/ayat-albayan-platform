import { Module } from '@nestjs/common';
import { GuardiansModule } from '@/modules/people/guardians/guardians.module';
import { TeachersModule } from '@/modules/people/teachers';
import { MergeService } from './merge.service';
import { StudentReads, StudentReadsRepo } from './reads';
import { StudentsController } from './students.controller';
import { StudentsService } from './students.service';
import { StudentsSettings } from './students.settings';

@Module({
  imports: [GuardiansModule, TeachersModule],
  controllers: [StudentsController],
  providers: [StudentsService, MergeService, StudentsSettings, StudentReads, StudentReadsRepo],
  exports: [StudentsService],
})
export class StudentsModule {}
