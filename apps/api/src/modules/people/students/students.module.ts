import { Module } from '@nestjs/common';
import { GuardiansModule } from '@/modules/people/guardians';
import { MergeService } from './merge.repo';
import { StudentsController } from './students.controller';
import { StudentsReadRepo } from './students.read.repo';
import { StudentsService } from './students.service';
import { StudentsWriteRepo } from './write/students-write.repo';

@Module({
  imports: [GuardiansModule],
  controllers: [StudentsController],
  providers: [StudentsService, StudentsWriteRepo, MergeService, StudentsReadRepo],
  exports: [StudentsService],
})
export class StudentsModule {}
