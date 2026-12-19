import { Module } from '@nestjs/common';
import { ClassroomSharedModule } from '@/modules/teaching/classroom/classroom-shared.module';
import { LiveRoomModule } from '@/modules/teaching/classroom/live/live-room.module';
import { LessonCallMissedJob } from './ending/lesson-call-missed.job';
import { LessonRingEnder } from './ending/lesson-ring.ender';
import { LessonRingListener } from './ending/lesson-ring.listener';
import { LessonCallRepo } from './store/lesson-call.repo';
import { LessonRingRepo } from './store/lesson-ring.repo';
import { LessonCallAccess } from './lesson-call.access';
import { LessonCallController } from './lesson-call.controller';
import { LessonCallPush } from './lesson-call.push';
import { LessonCallService } from './lesson-call.service';
import { LessonCallSettings } from './lesson-call.settings';
import { LessonRingPublicController } from './lesson-ring.public.controller';

/**
 * Ring to join (docs/79): the ring routes, the ring's ends (token, presence through RoomHooks,
 * the end for everyone through lesson_room.ended, the per-minute missed job). PushService and
 * CallSignal come from the global PushModule; the lesson role check from the classroom.
 */
@Module({
  imports: [ClassroomSharedModule, LiveRoomModule],
  controllers: [LessonCallController, LessonRingPublicController],
  providers: [
    ...[LessonCallSettings, LessonCallRepo, LessonRingRepo, LessonCallAccess, LessonCallPush],
    ...[LessonCallService, LessonRingEnder, LessonRingListener, LessonCallMissedJob],
  ],
})
export class LessonCallModule {}
