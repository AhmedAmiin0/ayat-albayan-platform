export {
  AGORA_CONFIG,
  agoraConfigOf,
  type AgoraEnv,
  type AgoraConfigSource,
  AgoraSeats,
  verifyPass,
} from './agora';
export {
  CLASSROOM_CLOUD_CONFIG,
  CLASSROOM_CONFIG,
  CLASSROOM_WEB_ORIGIN,
  type ClassroomConfig,
  classroomConfigOf,
  type ClassroomConfigSource,
  firstWebOrigin,
  RECORDING_CONFIG,
  type RecordingConfig,
} from './classroom.config';
export { ClassroomModule } from './classroom.module';
export { ClientEngines } from './engines/client-engines';
export type { EngineAware } from './engines/client-engines.types';
export { ClassroomSettings, type ClassroomSettingsValues } from './classroom.settings';
export { StudentLinkService } from './student-link/student-link.service';
export { familyWho } from './student-link/student-link.seat';
export type { FamilyJoinRole } from './student-link/student-link.types';
export { InternalMeetingJoinService } from './internal-meetings';
export {
  hashLinkToken,
  linkExpiry,
  looksLikeLinkToken,
  newLinkToken,
} from './join/join-link.token';
export {
  LIVEKIT_WEBHOOK_TYPE,
  LivekitWebhookController,
  registerLivekitWebhookParser,
} from './livekit/livekit-webhook.controller';
export {
  MeetingRecordingListService,
  RecordingListService,
  RecordingViews,
} from './recordings/recording-list.service';
export {
  type FinishInput,
  RecordingRepo,
  type RecordingRow,
} from './recordings/recording.repo';
export { ClassroomSharedModule } from './classroom-shared.module';
export { ClassroomRepo, type JoinLesson } from './classroom.repo';
export { ModerationRepo, principalOf } from './moderation/moderation.repo';
export { signedClaims } from './livekit/livekit-webhook';
export { notConfigured, studentBack } from './join/join-gate';
export {
  linkStudentOf,
  roomOf,
  studentMayRejoin,
  teacherMayRejoin,
} from './live/max-duration/kept-rooms';
export type { RoomLesson, RoomPerson } from './live/max-duration/kept-rooms.types';
export { readRoomLessons } from './live/max-duration/max-duration.repo';
