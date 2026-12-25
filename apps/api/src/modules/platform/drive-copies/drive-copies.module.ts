import { Module } from '@nestjs/common';
import { DriveBackupCopies } from './drive-copies';
import { DriveCopiesRepo } from './drive-copies.repo';

/**
 * Apart from the backup itself, which loads the Google sync, the lesson links and the teachers: the
 * teachers module asks the staff file, and the staff file asks this.
 */
@Module({ providers: [DriveCopiesRepo, DriveBackupCopies], exports: [DriveBackupCopies] })
export class DriveCopiesModule {}
