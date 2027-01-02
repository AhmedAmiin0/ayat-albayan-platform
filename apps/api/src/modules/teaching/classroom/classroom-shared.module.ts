import { Module } from '@nestjs/common';
import { livekitCloudEnv, livekitEnv, loadEnv } from '@/config/env/env';
import { recordingEnv } from '@/config/env/env.recording';
import { TeachersModule } from '@/modules/people/teachers';
import { SameHourModule } from '@/modules/teaching/lesson-links';
import {
  CLASSROOM_CLOUD_CONFIG,
  CLASSROOM_CONFIG,
  CLASSROOM_WEB_ORIGIN,
  FAMILY_JOIN_SECRET,
  FAMILY_WEB_ORIGIN,
  familyWebOrigin,
  firstWebOrigin,
  RECORDING_CONFIG,
  type ClassroomConfigSource,
  type RecordingConfig,
} from './classroom.config';
import { ClassroomRepo } from './classroom.repo';
import { ClassroomSettings } from './classroom.settings';
import { FamilyJoinLinks } from './family-link/family-join.links';
import { InternalMeetingsRepo } from './internal-meetings/internal-meetings.repo';
import { InternalMeetingsService } from './internal-meetings/internal-meetings.service';
import { PublicJoinLimit } from './join/join-limit';
import { LessonRoleService } from './join/lesson-role.service';
import { RoomAdmission } from './join/room-admission';
import { LIVEKIT_HTTP, LivekitApi } from './livekit/livekit-api';
import {
  CloudMeter,
  JoinServer,
  RoomServerPins,
  RoomServerRepo,
  RoomServers,
  ServerPeople,
  WebhookIntake,
} from './livekit/servers';
import { ModerationRepo } from './moderation/moderation.repo';
import { RecordingRepo } from './recordings/recording.repo';
import { RecordingStarter } from './recordings/recording.starter';

/**
 * What two or more classroom feature modules inject: the LiveKit config and client, the lesson
 * role check, room admission (with its moderation and recording reads), the one public join
 * limit, the meeting reads and the family join links.
 */
@Module({
  imports: [TeachersModule, SameHourModule],
  providers: [
    // Read per use: LIVEKIT_* may come from the database's integration config (no restart).
    {
      provide: CLASSROOM_CONFIG,
      useFactory: (): ClassroomConfigSource => () => livekitEnv(loadEnv()),
    },
    {
      provide: CLASSROOM_CLOUD_CONFIG,
      useFactory: (): ClassroomConfigSource => () => livekitCloudEnv(loadEnv()),
    },
    {
      provide: CLASSROOM_WEB_ORIGIN,
      useFactory: (): string => firstWebOrigin(loadEnv().WEB_ORIGIN),
    },
    {
      provide: FAMILY_WEB_ORIGIN,
      useFactory: (): string | null => familyWebOrigin(loadEnv().WEB_ORIGIN),
    },
    { provide: RECORDING_CONFIG, useFactory: (): RecordingConfig => recordingEnv(loadEnv()) },
    { provide: FAMILY_JOIN_SECRET, useFactory: () => loadEnv().FEEDBACK_TOKEN_SECRET ?? null },
    // null: the http core's global fetch (tests bind a double).
    { provide: LIVEKIT_HTTP, useValue: null },
    { provide: PublicJoinLimit, useFactory: () => new PublicJoinLimit() },
    ...[ClassroomSettings, ClassroomRepo, LivekitApi, LessonRoleService, RoomAdmission],
    ...[RoomServerRepo, RoomServerPins, ServerPeople, RoomServers, JoinServer, CloudMeter],
    ...[WebhookIntake, ModerationRepo, RecordingRepo, RecordingStarter, InternalMeetingsRepo],
    ...[InternalMeetingsService, FamilyJoinLinks],
  ],
  exports: [
    ...[CLASSROOM_CLOUD_CONFIG, WebhookIntake],
    ...[CLASSROOM_CONFIG, CLASSROOM_WEB_ORIGIN, PublicJoinLimit, ClassroomSettings, ClassroomRepo],
    ...[LivekitApi, LessonRoleService, RoomAdmission, ModerationRepo, RecordingRepo],
    ...[RecordingStarter, InternalMeetingsRepo, InternalMeetingsService, FamilyJoinLinks],
    FAMILY_WEB_ORIGIN,
  ],
})
export class ClassroomSharedModule {}
