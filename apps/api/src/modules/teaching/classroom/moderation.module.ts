import { Module } from '@nestjs/common';
import { RecordingsModule } from '@/modules/teaching/classroom/recordings';
import { ClassroomSharedModule } from './classroom-shared.module';
import { KickService } from './moderation/kick.service';
import { ModerationController } from './moderation/moderation.controller';
import { MuteLimit } from './moderation/mute-limit';
import {
  LessonMuteController,
  MeetingMuteController,
  MeetingMuteService,
  MuteService,
} from './moderation/mute';
import { RoomPersonRepo } from './moderation/room-person.repo';
import {
  LessonShareController,
  MeetingShareController,
  MeetingShareGrantService,
  ShareGrantService,
} from './moderation/share';

/** Kick, mute and screen-share grants; the moderation routes also list a lesson's recordings. */
@Module({
  imports: [ClassroomSharedModule, RecordingsModule],
  controllers: [
    ...[ModerationController, LessonMuteController, MeetingMuteController],
    ...[LessonShareController, MeetingShareController],
  ],
  providers: [
    { provide: MuteLimit, useFactory: () => new MuteLimit() },
    ...[KickService, RoomPersonRepo, MuteService, MeetingMuteService],
    ...[ShareGrantService, MeetingShareGrantService],
  ],
})
export class ModerationModule {}
