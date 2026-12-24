import { beforeEach, describe, expect, it, vi } from 'vitest';
import { CONFIG, decode, LESSON_ID } from '@/modules/teaching/classroom/classroom.fakes';
import type { FetchLike } from '@/common/infra/http/failure';
import { LivekitApi } from '@/modules/teaching/classroom/livekit/livekit-api';
import { sentBody, twirpAnswer } from '@/modules/teaching/classroom/livekit/tests/livekit.fakes';
import { participantEventOf, peopleIn } from '@/modules/teaching/classroom/livekit/livekit-webhook.room';
import { recordingQueries } from '@/modules/teaching/classroom/moderation/moderation.fakes';
import { RecordingLifecycle } from '@/modules/teaching/classroom/recordings/recording.lifecycle';
import type { RecordingRepo } from '@/modules/teaching/classroom/recordings/recording.repo';
import type { RecordingStarter } from '@/modules/teaching/classroom/recordings/recording.starter';
import {
  CLOUD,
  repoFake,
  serversOf,
} from '@/modules/teaching/classroom/livekit/servers/tests/room-servers.fakes';

const ROOM = `lesson-${LESSON_ID}`;
const EGRESS = { identity: 'EG_x', kind: 'EGRESS' };
let people: object[];
let rq: ReturnType<typeof recordingQueries>;
let starter: { startFor: ReturnType<typeof vi.fn>; configured: boolean };
const http = vi.fn<FetchLike>(async (url) =>
  twirpAnswer(200, url.endsWith('/ListParticipants') ? { participants: people } : {}),
);
const life = () => new RecordingLifecycle(new LivekitApi(CONFIG, http), rq as unknown as RecordingRepo, starter as unknown as RecordingStarter);
const methods = () => http.mock.calls.map(([url]) => url.split('/twirp/')[1]);

beforeEach(() => {
  http.mockClear();
  rq = recordingQueries();
  starter = { startFor: vi.fn().mockResolvedValue('started'), configured: true };
  people = [EGRESS, { identity: 'teacher-0123456789ab', kind: 'STANDARD' }];
});

describe('RecordingLifecycle', () => {
  it('an egress that ended while people remain is started again (the claim keeps it to one)', async () => {
    expect(await life().afterEgressEnded({ room: ROOM, status: 'done' })).toBe('restarted');
    expect(starter.startFor).toHaveBeenCalledWith({ kind: 'lesson', id: LESSON_ID });
  });

  it('a failed egress is not retried (no restart loop)', async () => {
    expect(await life().afterEgressEnded({ room: ROOM, status: 'failed' })).toBe('idle');
    expect(starter.startFor).not.toHaveBeenCalled();
  });

  it('…but not in an empty room, an unknown room, or without recording set up', async () => {
    people = [EGRESS];
    expect(await life().afterEgressEnded({ room: ROOM, status: 'done' })).toBe('idle');
    expect(await life().afterEgressEnded({ room: 'somewhere', status: 'done' })).toBe('idle');
    expect(await life().afterEgressEnded({ room: null, status: 'done' })).toBe('idle');
    starter.configured = false;
    people = [{ identity: 'guest-0123456789ab' }];
    expect(await life().afterEgressEnded({ room: ROOM, status: 'done' })).toBe('idle');
    expect(starter.startFor).not.toHaveBeenCalled();
  });

  it('the last person leaving stops the running egress', async () => {
    people = [EGRESS, { identity: 'guest-0123456789ab' }];
    expect(await life().afterLeft({ room: `meeting-${LESSON_ID}`, identity: 'guest-0123456789ab' })).toBe('stopped');
    expect(rq.runningEgress).toHaveBeenCalledWith({ kind: 'meeting', id: LESSON_ID });
    expect(methods()).toEqual(['livekit.RoomService/ListParticipants', 'livekit.Egress/StopEgress']);
    expect(sentBody(http.mock.calls[1]?.[1])).toEqual({ egress_id: 'EG_abc' });
  });

  it('someone still there, or nothing running: no stop; a LiveKit failure is swallowed', async () => {
    expect(await life().afterLeft({ room: ROOM, identity: 'guest-0123456789ab' })).toBe('idle');
    people = [];
    rq.runningEgress.mockResolvedValueOnce(null);
    expect(await life().afterLeft({ room: ROOM, identity: 'x' })).toBe('idle');
    http.mockRejectedValueOnce(new Error('down'));
    expect(await life().afterLeft({ room: ROOM, identity: 'x' })).toBe('idle');
    expect(methods()).not.toContain('livekit.Egress/StopEgress');
  });
});

describe('webhook room helpers', () => {
  it('participant_left with a room; people without recorders', () => {
    expect(participantEventOf({ event: 'participant_left', room: { name: 'r' }, participant: { identity: 'g' } })).toEqual({ kind: 'left', room: 'r', identity: 'g', sid: '', joinedAt: null, at: null });
    expect(participantEventOf({ event: 'participant_joined', room: { name: 'r' } })).toEqual({ kind: 'joined', room: 'r', identity: '', sid: '', joinedAt: null, at: null });
    expect(participantEventOf({ event: 'participant_left', room: {} })).toBeNull();
    expect(participantEventOf({ event: 'room_started', room: { name: 'r' } })).toBeNull();
    expect(peopleIn({ participants: [EGRESS, { identity: 'a', kind: 2 }, { identity: 'b' }, { identity: 'c' }, 'junk'] }, 'c')).toEqual(['b']);
    expect(peopleIn({})).toEqual([]);
  });

  it('StopEgress follows its room to LiveKit Cloud, signed with the Cloud key', async () => {
    people = [EGRESS];
    const { pins } = serversOf({ repo: repoFake({ server: 'cloud' }) });
    const api = new LivekitApi(CONFIG, http, pins);
    const repo = rq as unknown as RecordingRepo;
    const lifecycle = new RecordingLifecycle(api, repo, starter as unknown as RecordingStarter);
    expect(await lifecycle.afterLeft({ room: ROOM, identity: 'guest-1' })).toBe('stopped');
    const stop = http.mock.calls.find(([url]) => url.endsWith('/StopEgress'));
    expect(new URL(stop?.[0] ?? 'x:').host).toBe('academy.livekit.cloud');
    const auth = new Headers(stop?.[1]?.headers).get('authorization') ?? '';
    const claims = decode(auth.replace('Bearer ', ''), CLOUD.apiSecret);
    expect(claims).toMatchObject({ iss: CLOUD.apiKey, validSignature: true });
  });
});
