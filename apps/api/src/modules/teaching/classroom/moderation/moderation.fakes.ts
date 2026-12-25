// Test fixtures for classroom moderation and recordings (not shipped; excluded from the build).
import { createHash } from 'node:crypto';
import type { AcademySettings } from '@ab/settings';
import { vi } from 'vitest';
import { readerOf } from '@/common/settings/settings.fakes';
import { ClassroomSettings } from '@/modules/teaching/classroom/classroom.settings';
import type { TeachersRepo } from '@/modules/people/teachers/teachers.repo';
import type { ClassroomConfig, RecordingConfig } from '@/modules/teaching/classroom/classroom.config';
import type { ClassroomRepo } from '@/modules/teaching/classroom/classroom.repo';
import { CONFIG, LESSON_ID, OTHER_TEACHER, TEACHER, TEACHER_ID, type queries } from '@/modules/teaching/classroom/classroom.fakes';
import { LessonRoleService } from '@/modules/teaching/classroom/join/lesson-role.service';
import { signJwt } from '@/modules/teaching/classroom/livekit/livekit-token';
import type { FetchLike } from '@/common/infra/http/failure';
import { twirpAnswer } from '@/modules/teaching/classroom/livekit/tests/livekit.fakes';
import type { ModerationRepo, ParticipantRow, Principal } from './moderation.repo';
import type { RoomPersonRepo } from './room-person.repo';
import type { RecordingRow } from '@/modules/teaching/classroom/recordings/recording.repo';
import type { RecordingStarter } from '@/modules/teaching/classroom/recordings/recording.starter';
import { JoinServer, type RoomServers } from '@/modules/teaching/classroom/livekit/servers';
import { RoomAdmission } from '@/modules/teaching/classroom/join/room-admission';

export const S3: NonNullable<RecordingConfig> = {
  endpoint: 'https://project.storage.example.test/storage/v1/s3',
  region: 'eu-central-1',
  bucket: 'recordings',
  accessKey: 'access',
  secret: 'secret',
};

export const participantRow = (over: Partial<ParticipantRow> = {}): ParticipantRow => ({
  id: '00000000-0000-4000-8000-0000000000e1',
  lesson_id: LESSON_ID,
  identity: 'guest-0123456789ab',
  role: 'guest',
  user_id: null,
  join_link_id: '00000000-0000-4000-8000-0000000000f1',
  name: 'سهيلة',
  joined_at: '2026-10-05T16:01:00.000Z',
  entered_at: null,
  left_at: null,
  presence_at: null,
  ...over,
});

export const recordingRow = (over: Partial<RecordingRow> = {}): RecordingRow => ({
  id: '00000000-0000-4000-8000-0000000000aa',
  lesson_id: LESSON_ID,
  meeting_id: null,
  egress_id: 'EG_abc',
  status: 'done',
  file_path: `lessons/${LESSON_ID}/2026-10-05T16-00-00-000Z.mp4`,
  started_at: '2026-10-05T16:00:00.000Z',
  ended_at: '2026-10-05T17:00:00.000Z',
  error: null,
  size_bytes: null,
  visible_to_student: false,
  deleted_at: null,
  ...over,
});

/** Mocked ModerationQueries: nobody blocked, the guest participant found, a plain lesson. */
export function moderation() {
  return {
    addParticipant: vi.fn().mockResolvedValue(undefined),
    roomLessons: vi.fn<ModerationRepo['roomLessons']>().mockResolvedValue([]),
    participant: vi.fn().mockResolvedValue(participantRow()),
    isBlocked: vi.fn().mockResolvedValue(false),
    roomFlags: vi.fn().mockResolvedValue({ trial: false, mode: null, link: null }),
    block: vi.fn().mockResolvedValue(undefined),
  };
}

/** Mocked RoomPersonRepo: the person is the one principal, holding no other identity. */
export const roomPersons = () => ({
  principalsOf: vi.fn(async (_lessonId: string, p: Principal) => [p]),
  identitiesOf: vi.fn<RoomPersonRepo['identitiesOf']>(async () => ({ inside: [], left: [] })),
});

/** Mocked RecordingQueries: the claim succeeds. */
export function recordingQueries() {
  return {
    claim: vi.fn().mockResolvedValue('00000000-0000-4000-8000-0000000000aa'),
    attachEgress: vi.fn().mockResolvedValue(undefined),
    finish: vi.fn().mockResolvedValue(undefined),
    finishByEgress: vi.fn().mockResolvedValue(undefined),
    forTarget: vi.fn().mockResolvedValue([recordingRow()]),
    runningEgress: vi.fn().mockResolvedValue('EG_abc'),
  };
}

export const recorder = () => ({ startFor: vi.fn().mockResolvedValue('started'), configured: true });

/** A stub LiveKit transport answering `status` with `body` (JSON), recording every call. */
export function http(answer: { status?: number; body?: object } = {}) {
  return vi.fn<FetchLike>(async () => twirpAnswer(answer.status ?? 200, answer.body));
}

const teachersFake = () => ({
  idByProfile: vi.fn(async (id: string) => (id === TEACHER.id ? TEACHER_ID : id === OTHER_TEACHER.id ? 'other' : null)),
});

interface JoinDeps {
  q: ReturnType<typeof queries>;
  mod?: ReturnType<typeof moderation>;
  rec?: ReturnType<typeof recorder>;
  teachers?: { idByProfile: ReturnType<typeof vi.fn> };
  config?: ClassroomConfig;
  settings?: Partial<AcademySettings>;
  /** The server picker (default: every room on the academy's own server). */
  servers?: Pick<RoomServers, 'admit'>;
  /** Agora's seats, for a picker that answers with it. */
  seats?: ConstructorParameters<typeof JoinServer>[2];
}

/** Real LessonRoleService over the mocked queries. */
export const rolesOf = (d: JoinDeps): LessonRoleService =>
  new LessonRoleService(d.q as unknown as ClassroomRepo, (d.teachers ?? teachersFake()) as unknown as TeachersRepo);

/** Every room on the academy's own server, as when LiveKit Cloud is not set up. */
const ownServer: Pick<RoomServers, 'admit'> = {
  admit: async ({ local }) => ({ on: 'livekit', livekit: local }),
};
const noSeats = { take: () => Promise.reject(new Error('no room is on Agora')) };

const joinServerOf = ({ config = CONFIG, servers = ownServer, seats = noSeats }: JoinDeps) =>
  new JoinServer(config, servers, seats);

/** Real RoomAdmission over the mocked moderation queries and recorder. */
export const admissionOf = (d: JoinDeps): RoomAdmission =>
  new RoomAdmission(
    joinServerOf(d),
    (d.mod ?? moderation()) as unknown as ModerationRepo,
    (d.rec ?? recorder()) as unknown as RecordingStarter,
    readerOf(ClassroomSettings, d.settings),
  );

/** The Authorization header LiveKit sends with a webhook body (bare JWT, sha256 claim of the body). */
export function signedWebhook(body: Buffer, opts: { now: Date; over?: object; secret?: string }): string {
  const nowS = Math.floor(opts.now.getTime() / 1000);
  const sha256 = createHash('sha256').update(body).digest('base64');
  return signJwt(opts.secret ?? CONFIG.apiSecret, { iss: CONFIG.apiKey, nbf: nowS - 5, exp: nowS + 300, sha256, ...opts.over });
}
