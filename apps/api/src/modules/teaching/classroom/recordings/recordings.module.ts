import { Module } from '@nestjs/common';
import { ClassroomSharedModule } from '@/modules/teaching/classroom/classroom-shared.module';
import { RecordingListService } from './recording-list.service';
import { MeetingRecordingListService } from './meeting-recording-list.service';
import { RecordingViews } from './recording-views';
import { RecordingLifecycle } from './recording.lifecycle';
import { MeetingRecordingsController } from './recordings.controller';
import { RecordingStatusController } from './recording-status.controller';

/** The moderation routes list a lesson's recordings; the LiveKit webhook drives the lifecycle. */
@Module({
  imports: [ClassroomSharedModule],
  controllers: [MeetingRecordingsController, RecordingStatusController],
  providers: [
    ...[RecordingViews, RecordingListService, MeetingRecordingListService, RecordingLifecycle],
  ],
  exports: [RecordingViews, RecordingListService, RecordingLifecycle],
})
export class RecordingsModule {}
